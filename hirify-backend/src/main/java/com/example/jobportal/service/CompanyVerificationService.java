package com.example.jobportal.service;

import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.service.CompanyReferenceSource.VerifiedCompanyReference;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.IDN;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Independent company consistency (R07) and impersonation risk (R08) evaluation service.
 * Never alters XLM-R scores, R01-R06 rule hits, queue state, or job approval status.
 */
@Service
@SuppressWarnings("null")
public class CompanyVerificationService {

    public static final String RULE_R07 = "R07";
    public static final String RULE_R08 = "R08";
    public static final String R07_VERSION = "company-consistency-0.1.0";
    public static final String R08_VERSION = "impersonation-risk-0.1.0";

    public static final String STATUS_NO_CONFLICT_FOUND = "NO_CONFLICT_FOUND";
    public static final String STATUS_NEEDS_REVIEW = "NEEDS_REVIEW";
    public static final String STATUS_INSUFFICIENT_DATA = "INSUFFICIENT_DATA";
    public static final String STATUS_NOT_EVALUATED = "NOT_EVALUATED";

    private static final int MAX_CACHE_ENTRIES = 1000;
    private static final Duration DEFAULT_CACHE_TTL = Duration.ofMinutes(15);

    private static final Set<String> FREE_WEBMAIL_DOMAINS = Set.of(
            "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
            "yahoo.com", "yahoo.com.vn", "ymail.com", "icloud.com", "me.com", "mac.com",
            "proton.me", "protonmail.com", "zoho.com", "yandex.com", "gmx.com", "aol.com", "mail.com"
    );

    private static final Set<String> MULTI_LABEL_PUBLIC_SUFFIXES = Set.of(
            "com.vn", "net.vn", "org.vn", "edu.vn", "gov.vn", "info.vn", "biz.vn", "name.vn", "int.vn", "pro.vn",
            "co.uk", "org.uk", "ac.uk", "co.jp", "ne.jp", "or.jp",
            "com.au", "net.au", "org.au", "com.sg", "org.sg",
            "co.kr", "com.tw", "com.hk", "co.in", "com.br", "com.cn"
    );

    private static final Set<String> IMPERSONATION_AFFIXES = Set.of(
            "career", "careers", "job", "jobs", "tuyendung", "hr", "hiring",
            "verify", "verified", "official", "support", "portal", "auth", "login", "recruitment", "vn"
    );

    private static final List<String> LEGAL_ENTITY_PREFIXES = List.of(
            "cong ty co phan tap doan",
            "cong ty co phan",
            "cong ty tnhh mtv",
            "cong ty tnhh mot thanh vien",
            "cong ty tnhh",
            "cong ty trach nhiem huu han",
            "cong ty",
            "tap doan",
            "ctcp",
            "tnhh"
    );

    private static final List<String> LEGAL_ENTITY_SUFFIXES = List.of(
            "joint stock company", "limited liability company", "co., ltd", "co.,ltd", "jsc", "ltd", "llc", "inc", "corp"
    );

    private final JobRepository jobs;
    private final CompanyRecruiterRepository memberships;
    private final CompanyReferenceSource referenceSource;
    private final Map<Long, CachedVerification> cache = new LinkedHashMap<>(128, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<Long, CachedVerification> eldest) {
            return size() > MAX_CACHE_ENTRIES;
        }
    };

    @Autowired
    public CompanyVerificationService(
            JobRepository jobs,
            CompanyRecruiterRepository memberships,
            CompanyReferenceSource referenceSource) {
        this.jobs = jobs;
        this.memberships = memberships;
        this.referenceSource = referenceSource;
    }

    @Transactional(readOnly = true)
    public CompanyVerificationResult verifyJob(Long jobId) {
        return evaluate(jobId, false);
    }

    @Transactional(readOnly = true)
    public CompanyVerificationResult refreshJobVerification(Long jobId) {
        return evaluate(jobId, true);
    }

    /**
     * Evaluate R07 and R08 directly from in-memory entities (useful for isolated unit checks).
     */
    public CompanyVerificationResult evaluateContext(
            Job job,
            Company company,
            List<CompanyRecruiter> companyMemberships,
            boolean forceRefresh) {
        Instant now = Instant.now();
        List<CompanyRecruiter> sortedMemberships = sortMemberships(companyMemberships);
        List<VerifiedCompanyReference> refs = Optional.ofNullable(referenceSource.findAll()).orElse(List.of());
        String refSourceName = Optional.ofNullable(referenceSource.sourceName()).orElse("NONE");
        Instant refUpdatedAt = Optional.ofNullable(referenceSource.updatedAt()).orElse(Instant.EPOCH);

        String fingerprint = computeContextFingerprint(job, company, sortedMemberships, refs, refSourceName, refUpdatedAt);
        Long jobId = job != null ? job.getId() : null;

        boolean staleInvalidated = false;
        if (jobId != null) {
            synchronized (cache) {
                CachedVerification previous = cache.get(jobId);
                if (previous != null) {
                    boolean fingerprintChanged = !previous.fingerprint().equals(fingerprint);
                    boolean expired = Duration.between(previous.result().checkedAt(), now).compareTo(DEFAULT_CACHE_TTL) > 0;
                    if (!forceRefresh && !fingerprintChanged && !expired) {
                        return previous.result();
                    }
                    staleInvalidated = fingerprintChanged;
                }
            }
        }

        CompanyContext context = buildCompanyContext(company, sortedMemberships);
        VerificationRuleResult r07 = evaluateR07(context, refs, now);
        VerificationRuleResult r08 = evaluateR08(context, refs, refSourceName, now);

        String summaryStatus = deriveSummaryStatus(r07, r08);
        boolean externallyVerified = STATUS_NO_CONFLICT_FOUND.equals(r08.status()) && !refs.isEmpty();

        CompanyVerificationResult result = new CompanyVerificationResult(
                jobId,
                fingerprint,
                staleInvalidated,
                now,
                refSourceName,
                externallyVerified,
                false,
                context.toSnapshot(),
                List.of(r07, r08),
                summaryStatus
        );

        if (jobId != null) {
            synchronized (cache) {
                cache.put(jobId, new CachedVerification(fingerprint, result));
            }
        }
        return result;
    }

    private CompanyVerificationResult evaluate(Long jobId, boolean forceRefresh) {
        Job job = jobs.findWithCompanyById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tin tuyển dụng ID: " + jobId));
        Company company = job.getCompany();
        List<CompanyRecruiter> companyMemberships = company == null || company.getId() == null
                ? List.of()
                : memberships.findWithRecruiterByCompanyIds(List.of(company.getId()));
        return evaluateContext(job, company, companyMemberships, forceRefresh);
    }

    private VerificationRuleResult evaluateR07(
            CompanyContext ctx,
            List<VerifiedCompanyReference> refs,
            Instant checkedAt) {
        List<VerificationFinding> findings = new ArrayList<>();
        if (ctx.company() == null) {
            findings.add(new VerificationFinding(
                    "MISSING_COMPANY_PROFILE",
                    "INFO",
                    "Tin tuyển dụng chưa liên kết với hồ sơ doanh nghiệp.",
                    null,
                    "Hồ sơ doanh nghiệp hợp lệ"
            ));
            return new VerificationRuleResult(
                    RULE_R07,
                    "Tính nhất quán doanh nghiệp",
                    STATUS_INSUFFICIENT_DATA,
                    "Kiểm tra lại liên kết doanh nghiệp của tin tuyển dụng trước khi phê duyệt.",
                    findings,
                    "INTERNAL_DB_DECLARED",
                    checkedAt,
                    R07_VERSION
            );
        }

        String internalStatus = normalizeText(ctx.company().getStatus()).toUpperCase(Locale.ROOT);
        if ("REJECTED".equals(internalStatus)) {
            findings.add(new VerificationFinding(
                    "COMPANY_INTERNALLY_REJECTED",
                    "HIGH",
                    "Hồ sơ doanh nghiệp hiện đang ở trạng thái REJECTED trong hệ thống nội bộ.",
                    internalStatus,
                    "APPROVED hoặc đang rà soát lại"
            ));
        } else if ("PENDING".equals(internalStatus)) {
            findings.add(new VerificationFinding(
                    "COMPANY_INTERNAL_APPROVAL_PENDING",
                    "INFO",
                    "Hồ sơ doanh nghiệp đang ở trạng thái PENDING nội bộ (có thể vừa tạo mới hoặc mới cập nhật thông tin).",
                    internalStatus,
                    "Trạng thái nội bộ, chưa phải căn cứ kết luận mạo danh"
            ));
        }

        if (ctx.totalRecruiters() == 0) {
            findings.add(new VerificationFinding(
                    "NO_RECRUITER_MEMBERSHIPS",
                    "HIGH",
                    "Doanh nghiệp chưa có tài khoản nhà tuyển dụng nào được gắn quyền đại diện.",
                    "0 thành viên HR",
                    "Ít nhất 1 MAIN_HR/HR đã APPROVED và đang hoạt động"
            ));
        } else if (ctx.approvedActiveRecruiters() == 0) {
            findings.add(new VerificationFinding(
                    "NO_APPROVED_ACTIVE_RECRUITER",
                    "HIGH",
                    "Không có nhà tuyển dụng nào vừa đang hoạt động vừa có quyền đại diện APPROVED.",
                    String.format("APPROVED không hoạt động: %d, PENDING: %d, REJECTED: %d",
                            ctx.inactiveApprovedRecruiters(), ctx.pendingRecruiters(), ctx.rejectedRecruiters()),
                    "Ít nhất 1 HR có status=APPROVED và user.isActive=true"
            ));
        } else if (ctx.inactiveApprovedRecruiters() > 0) {
            findings.add(new VerificationFinding(
                    "INACTIVE_APPROVED_RECRUITER",
                    "MEDIUM",
                    "Tồn tại tài khoản HR đã duyệt đại diện nhưng hiện đang bị khóa hoặc ngừng hoạt động.",
                    String.valueOf(ctx.inactiveApprovedRecruiters()),
                    "Tài khoản đại diện hoạt động bình thường"
            ));
        }

        String rawWebsite = normalizeText(ctx.company().getWebsite());
        NormalizedDomain websiteDomain = ctx.websiteDomain();
        if (!rawWebsite.isEmpty() && !websiteDomain.valid()) {
            findings.add(new VerificationFinding(
                    "INVALID_COMPANY_WEBSITE",
                    "MEDIUM",
                    "Website doanh nghiệp khai báo không hợp lệ hoặc không trích xuất được tên miền.",
                    rawWebsite,
                    "URL hoặc tên miền hợp lệ"
            ));
        } else if (rawWebsite.isEmpty()) {
            findings.add(new VerificationFinding(
                    "MISSING_COMPANY_WEBSITE",
                    "INFO",
                    "Doanh nghiệp chưa khai báo website nên không thể đối chiếu chéo tên miền.",
                    "Trống",
                    "Website chính thức của doanh nghiệp (nếu có)"
            ));
        }

        boolean usedPersonalWebmail = false;
        for (RecruiterContactSnapshot contact : ctx.contacts()) {
            if (!"APPROVED".equals(contact.membershipStatus()) || !contact.active()) {
                continue;
            }
            if (contact.personalWebmail()) {
                usedPersonalWebmail = true;
                continue;
            }
            NormalizedDomain emailDomain = normalizeDomain(contact.emailDomain());
            if (emailDomain.valid() && websiteDomain.valid()) {
                boolean aligned = isSameOrSubdomain(emailDomain.asciiHost(), websiteDomain.registrableDomain())
                        || isSameOrSubdomain(websiteDomain.asciiHost(), emailDomain.registrableDomain());
                if (!aligned) {
                    findings.add(new VerificationFinding(
                            "EMAIL_WEBSITE_DOMAIN_MISMATCH",
                            "HIGH",
                            "Tên miền email doanh nghiệp của HR không khớp với tên miền website doanh nghiệp tự khai báo.",
                            emailDomain.asciiHost(),
                            websiteDomain.registrableDomain()
                    ));
                }
            }
        }

        if (usedPersonalWebmail) {
            findings.add(new VerificationFinding(
                    "PERSONAL_WEBMAIL_IN_USE",
                    "INFO",
                    "Nhà tuyển dụng sử dụng email cá nhân (Gmail/Outlook/Yahoo...); đây không phải dấu hiệu lừa đảo nhưng không chứng minh quyền sở hữu tên miền.",
                    ctx.contacts().stream()
                            .filter(RecruiterContactSnapshot::personalWebmail)
                            .map(RecruiterContactSnapshot::emailDomain)
                            .distinct()
                            .toList()
                            .toString(),
                    "Đối chiếu thêm nếu doanh nghiệp lớn thường dùng email tên miền riêng"
            ));
        }

        // If a trusted reference matches the company exactly by normalized identity, compare declared info against it
        Optional<VerifiedCompanyReference> exactRef = findExactCompanyReference(ctx.company().getName(), refs);
        if (exactRef.isPresent()) {
            VerifiedCompanyReference ref = exactRef.get();
            List<NormalizedDomain> officialDomains = ref.officialDomains().stream()
                    .map(CompanyVerificationService::normalizeDomain)
                    .filter(NormalizedDomain::valid)
                    .toList();
            if (!officialDomains.isEmpty()) {
                if (websiteDomain.valid() && officialDomains.stream().noneMatch(off -> isSameOrSubdomain(websiteDomain.asciiHost(), off.asciiHost()))) {
                    findings.add(new VerificationFinding(
                            "VERIFIED_PROFILE_WEBSITE_CONFLICT",
                            "HIGH",
                            "Website khai báo mâu thuẫn với tên miền chính thức trong nguồn tham chiếu doanh nghiệp.",
                            websiteDomain.asciiHost(),
                            String.join(", ", ref.officialDomains())
                    ));
                }
                for (RecruiterContactSnapshot contact : ctx.contacts()) {
                    if (!"APPROVED".equals(contact.membershipStatus()) || !contact.active() || contact.personalWebmail()) {
                        continue;
                    }
                    NormalizedDomain emailDomain = normalizeDomain(contact.emailDomain());
                    if (emailDomain.valid() && officialDomains.stream().noneMatch(off -> isSameOrSubdomain(emailDomain.asciiHost(), off.asciiHost()))) {
                        findings.add(new VerificationFinding(
                                "VERIFIED_PROFILE_EMAIL_CONFLICT",
                                "HIGH",
                                "Tên miền email công vụ của HR mâu thuẫn với tên miền đã xác minh của doanh nghiệp.",
                                emailDomain.asciiHost(),
                                String.join(", ", ref.officialDomains())
                        ));
                    }
                }
            }
        }

        boolean hasConflict = findings.stream().anyMatch(f -> "HIGH".equals(f.severity()) || "MEDIUM".equals(f.severity()));
        String status;
        String guidance;
        if (hasConflict) {
            status = STATUS_NEEDS_REVIEW;
            guidance = "Cần kiểm tra quyền đại diện HR trong CompanyRecruiter và đối chiếu lại website/email liên hệ của doanh nghiệp trước khi duyệt tin.";
        } else if (!websiteDomain.valid()) {
            status = STATUS_INSUFFICIENT_DATA;
            guidance = "Doanh nghiệp thiếu website hợp lệ để đối chiếu tự động; admin cân nhắc kiểm tra thông tin định danh bổ sung nếu cần (không coi thiếu dữ liệu là lừa đảo).";
        } else {
            status = STATUS_NO_CONFLICT_FOUND;
            guidance = "Không phát hiện mâu thuẫn trong dữ liệu nội bộ hiện có (lưu ý: hồ sơ tự khai vẫn cần đánh giá ngữ cảnh nếu có dấu hiệu bất thường).";
        }

        return new VerificationRuleResult(
                RULE_R07,
                "Tính nhất quán doanh nghiệp",
                status,
                guidance,
                findings,
                exactRef.isPresent() ? referenceSource.sourceName() : "INTERNAL_DB_DECLARED",
                checkedAt,
                R07_VERSION
        );
    }

    private VerificationRuleResult evaluateR08(
            CompanyContext ctx,
            List<VerifiedCompanyReference> refs,
            String refSourceName,
            Instant checkedAt) {
        List<VerificationFinding> findings = new ArrayList<>();
        if (ctx.company() == null) {
            findings.add(new VerificationFinding(
                    "MISSING_COMPANY_PROFILE",
                    "INFO",
                    "Không có hồ sơ doanh nghiệp để kiểm tra nguy cơ mạo danh.",
                    null,
                    null
            ));
            return new VerificationRuleResult(
                    RULE_R08,
                    "Rủi ro mạo danh doanh nghiệp",
                    STATUS_INSUFFICIENT_DATA,
                    "Kiểm tra lại dữ liệu doanh nghiệp gắn với tin tuyển dụng.",
                    findings,
                    refSourceName,
                    checkedAt,
                    R08_VERSION
            );
        }

        if (refs.isEmpty()) {
            findings.add(new VerificationFinding(
                    "NO_TRUSTED_REFERENCE_SOURCE",
                    "INFO",
                    "Hệ thống chưa cấu hình nguồn dữ liệu doanh nghiệp đã xác minh độc lập; không dùng danh sách thương hiệu hardcode và không tự ý truy cập website ngoài.",
                    "referenceSource = " + refSourceName,
                    "Nguồn tham chiếu doanh nghiệp đáng tin cậy"
            ));
            return new VerificationRuleResult(
                    RULE_R08,
                    "Rủi ro mạo danh doanh nghiệp",
                    STATUS_NOT_EVALUATED,
                    "Chưa thể đánh giá mạo danh tự động khi thiếu nguồn tham chiếu tin cậy. Admin cần tự đối chiếu tên miền và kênh tuyển dụng chính thức nếu có nghi ngờ.",
                    findings,
                    refSourceName,
                    checkedAt,
                    R08_VERSION
            );
        }

        List<DomainObservation> observedDomains = collectCorporateDomains(ctx);
        for (DomainObservation obs : observedDomains) {
            for (VerifiedCompanyReference ref : refs) {
                List<NormalizedDomain> officialDomains = ref.officialDomains().stream()
                        .map(CompanyVerificationService::normalizeDomain)
                        .filter(NormalizedDomain::valid)
                        .toList();
                for (NormalizedDomain off : officialDomains) {
                    Optional<String> lookalikeReason = detectLookalikeReason(obs.domain(), off);
                    if (lookalikeReason.isPresent()) {
                        findings.add(new VerificationFinding(
                                "DOMAIN_LOOKALIKE_DETECTED",
                                "HIGH",
                                String.format("Tên miền %s từ %s có dấu hiệu bắt chước tên miền tham chiếu %s (%s).",
                                        obs.domain().asciiHost(), obs.sourceLabel(), off.asciiHost(), lookalikeReason.get()),
                                obs.domain().asciiHost(),
                                off.asciiHost() + " (" + ref.companyName() + ")"
                        ));
                    } else if (isSameOrSubdomain(obs.domain().asciiHost(), off.asciiHost())
                            && !companyNamesShareCoreIdentity(ctx.company().getName(), ref)) {
                        findings.add(new VerificationFinding(
                                "FOREIGN_OFFICIAL_DOMAIN_CLAIMED",
                                "HIGH",
                                String.format("Tên doanh nghiệp khai báo không khớp với chủ sở hữu tên miền tham chiếu %s.",
                                        off.asciiHost()),
                                ctx.company().getName() + " @ " + obs.domain().asciiHost(),
                                ref.companyName() + " @ " + off.asciiHost()
                        ));
                    }
                }
            }
        }

        Optional<VerifiedCompanyReference> exactRef = findExactCompanyReference(ctx.company().getName(), refs);
        if (exactRef.isPresent()) {
            VerifiedCompanyReference ref = exactRef.get();
            List<NormalizedDomain> officialDomains = ref.officialDomains().stream()
                    .map(CompanyVerificationService::normalizeDomain)
                    .filter(NormalizedDomain::valid)
                    .toList();
            if (!officialDomains.isEmpty()) {
                for (DomainObservation obs : observedDomains) {
                    boolean matchesOfficial = officialDomains.stream()
                            .anyMatch(off -> isSameOrSubdomain(obs.domain().asciiHost(), off.asciiHost()));
                    if (!matchesOfficial) {
                        findings.add(new VerificationFinding(
                                "DECLARED_IDENTITY_DOMAIN_MISMATCH",
                                "HIGH",
                                String.format("Hồ sơ khai báo trùng danh tính '%s' nhưng %s dùng tên miền %s ngoài danh sách tên miền chính thức.",
                                        ref.companyName(), obs.sourceLabel(), obs.domain().asciiHost()),
                                obs.domain().asciiHost(),
                                String.join(", ", ref.officialDomains())
                        ));
                    }
                }
            }
        }

        if (!findings.isEmpty()) {
            return new VerificationRuleResult(
                    RULE_R08,
                    "Rủi ro mạo danh doanh nghiệp",
                    STATUS_NEEDS_REVIEW,
                    "Cần đối chiếu trực tiếp tên miền tuyển dụng chính thức và xác minh tư cách đại diện của nhà tuyển dụng theo nguồn tham chiếu.",
                    findings,
                    refSourceName,
                    checkedAt,
                    R08_VERSION
            );
        }

        if (observedDomains.isEmpty()) {
            findings.add(new VerificationFinding(
                    "INSUFFICIENT_DOMAIN_SIGNALS",
                    "INFO",
                    "Không có website hoặc email tên miền riêng của doanh nghiệp để đối chiếu với nguồn tham chiếu (email cá nhân Gmail/Outlook không bị coi là dấu hiệu giả mạo).",
                    exactRef.map(VerifiedCompanyReference::companyName).orElse(normalizeText(ctx.company().getName())),
                    "Website hoặc email tên miền doanh nghiệp"
            ));
            return new VerificationRuleResult(
                    RULE_R08,
                    "Rủi ro mạo danh doanh nghiệp",
                    STATUS_INSUFFICIENT_DATA,
                    "Thiếu tên miền website/email doanh nghiệp để đối chiếu; admin xác minh thủ công khi cần.",
                    findings,
                    refSourceName,
                    checkedAt,
                    R08_VERSION
            );
        }

        if (exactRef.isPresent()) {
            findings.add(new VerificationFinding(
                    "REFERENCE_DOMAIN_MATCHED",
                    "INFO",
                    "Tên miền khai báo khớp với tên miền chính thức trong nguồn tham chiếu đối với doanh nghiệp này.",
                    observedDomains.stream().map(o -> o.domain().asciiHost()).distinct().toList().toString(),
                    String.join(", ", exactRef.get().officialDomains())
            ));
            return new VerificationRuleResult(
                    RULE_R08,
                    "Rủi ro mạo danh doanh nghiệp",
                    STATUS_NO_CONFLICT_FOUND,
                    "Tên miền phù hợp với nguồn tham chiếu hiện tại; vẫn cần lưu ý các dấu hiệu nội dung từ XLM-R và R01–R06.",
                    findings,
                    refSourceName,
                    checkedAt,
                    R08_VERSION
            );
        }

        findings.add(new VerificationFinding(
                "COMPANY_NOT_IN_REFERENCE_REGISTRY",
                "INFO",
                "Doanh nghiệp không nằm trong danh sách tham chiếu đối chứng và không phát hiện tên miền bắt chước các thương hiệu đã đăng ký tham chiếu.",
                ctx.company().getName(),
                "Không áp dụng kết luận tự động nếu doanh nghiệp nằm ngoài danh mục tham chiếu"
        ));
        return new VerificationRuleResult(
                RULE_R08,
                "Rủi ro mạo danh doanh nghiệp",
                STATUS_NOT_EVALUATED,
                "Doanh nghiệp chưa thuộc nguồn tham chiếu độc lập; admin rà soát bình thường khi cần thiết.",
                findings,
                refSourceName,
                checkedAt,
                R08_VERSION
        );
    }

    private CompanyContext buildCompanyContext(Company company, List<CompanyRecruiter> sortedMemberships) {
        if (company == null) {
            return new CompanyContext(null, NormalizedDomain.invalid(), List.of(), 0, 0, 0, 0, 0);
        }
        NormalizedDomain websiteDomain = normalizeDomain(company.getWebsite());
        List<RecruiterContactSnapshot> contacts = new ArrayList<>();
        int approvedActive = 0;
        int inactiveApproved = 0;
        int pending = 0;
        int rejected = 0;
        for (CompanyRecruiter cr : sortedMemberships) {
            User recruiter = cr.getRecruiter();
            String email = recruiter != null ? normalizeText(recruiter.getEmail()) : "";
            NormalizedDomain emailDomain = extractEmailDomain(email);
            boolean personalWebmail = emailDomain.valid() && isPersonalWebmail(emailDomain.asciiHost());
            boolean userActive = recruiter != null && Boolean.TRUE.equals(recruiter.getIsActive());
            String membershipStatus = cr.getStatus() != null ? cr.getStatus().name() : "UNKNOWN";

            if (cr.getStatus() == CompanyRecruiterStatus.APPROVED) {
                if (userActive) {
                    approvedActive++;
                } else {
                    inactiveApproved++;
                }
            } else if (cr.getStatus() == CompanyRecruiterStatus.PENDING) {
                pending++;
            } else if (cr.getStatus() == CompanyRecruiterStatus.REJECTED) {
                rejected++;
            }

            contacts.add(new RecruiterContactSnapshot(
                    recruiter != null ? recruiter.getId() : null,
                    recruiter != null ? normalizeText(recruiter.getFullName()) : "",
                    cr.getRole() != null ? cr.getRole().name() : "UNKNOWN",
                    membershipStatus,
                    userActive,
                    emailDomain.valid() ? emailDomain.asciiHost() : "",
                    emailDomain.valid() ? emailDomain.registrableDomain() : "",
                    personalWebmail
            ));
        }
        return new CompanyContext(
                company,
                websiteDomain,
                List.copyOf(contacts),
                sortedMemberships.size(),
                approvedActive,
                inactiveApproved,
                pending,
                rejected
        );
    }

    private List<DomainObservation> collectCorporateDomains(CompanyContext ctx) {
        List<DomainObservation> list = new ArrayList<>();
        if (ctx.websiteDomain().valid() && !isPersonalWebmail(ctx.websiteDomain().asciiHost())) {
            list.add(new DomainObservation(ctx.websiteDomain(), "website doanh nghiệp"));
        }
        for (RecruiterContactSnapshot contact : ctx.contacts()) {
            if (!"APPROVED".equals(contact.membershipStatus()) || !contact.active() || contact.personalWebmail()) {
                continue;
            }
            NormalizedDomain d = normalizeDomain(contact.emailDomain());
            if (d.valid()) {
                list.add(new DomainObservation(d, "email HR (" + contact.role() + ")"));
            }
        }
        return list;
    }

    private String deriveSummaryStatus(VerificationRuleResult r07, VerificationRuleResult r08) {
        if (STATUS_NEEDS_REVIEW.equals(r07.status()) || STATUS_NEEDS_REVIEW.equals(r08.status())) {
            return STATUS_NEEDS_REVIEW;
        }
        if (STATUS_INSUFFICIENT_DATA.equals(r07.status()) || STATUS_INSUFFICIENT_DATA.equals(r08.status())) {
            return STATUS_INSUFFICIENT_DATA;
        }
        if (STATUS_NO_CONFLICT_FOUND.equals(r07.status()) || STATUS_NO_CONFLICT_FOUND.equals(r08.status())) {
            return STATUS_NO_CONFLICT_FOUND;
        }
        return STATUS_NOT_EVALUATED;
    }

    private List<CompanyRecruiter> sortMemberships(List<CompanyRecruiter> input) {
        if (input == null || input.isEmpty()) {
            return List.of();
        }
        return input.stream()
                .sorted(Comparator
                        .comparing((CompanyRecruiter cr) -> cr.getId() != null ? cr.getId() : Long.MAX_VALUE)
                        .thenComparing(cr -> cr.getRecruiter() != null && cr.getRecruiter().getEmail() != null
                                ? cr.getRecruiter().getEmail() : ""))
                .toList();
    }

    private String computeContextFingerprint(
            Job job,
            Company company,
            List<CompanyRecruiter> membershipsList,
            List<VerifiedCompanyReference> refs,
            String refSourceName,
            Instant refUpdatedAt) {
        StringBuilder sb = new StringBuilder();
        sb.append("job=").append(job != null ? job.getId() : null)
                .append('|').append(job != null && job.getStatus() != null ? job.getStatus().name() : "")
                .append('\n');
        if (company != null) {
            sb.append("company=").append(company.getId())
                    .append('|').append(normalizeText(company.getName()))
                    .append('|').append(normalizeText(company.getStatus()))
                    .append('|').append(normalizeText(company.getWebsite()))
                    .append('|').append(normalizeText(company.getAddress()))
                    .append('|').append(normalizeText(company.getCompanySize()))
                    .append('|').append(normalizeText(company.getLogoUrl()))
                    .append('\n');
        } else {
            sb.append("company=null\n");
        }
        for (CompanyRecruiter cr : membershipsList) {
            User u = cr.getRecruiter();
            sb.append("member=").append(cr.getId())
                    .append('|').append(cr.getRole() != null ? cr.getRole().name() : "")
                    .append('|').append(cr.getStatus() != null ? cr.getStatus().name() : "")
                    .append('|').append(u != null ? u.getId() : null)
                    .append('|').append(u != null ? normalizeText(u.getEmail()) : "")
                    .append('|').append(u != null ? normalizeText(u.getFullName()) : "")
                    .append('|').append(u != null ? u.getIsActive() : null)
                    .append('\n');
        }
        sb.append("refSource=").append(normalizeText(refSourceName))
                .append('|').append(refUpdatedAt)
                .append('\n');
        refs.stream()
                .sorted(Comparator.comparing(r -> normalizeText(r.companyName())))
                .forEach(r -> sb.append("ref=").append(normalizeText(r.companyName()))
                        .append('|').append(String.join(",", r.officialDomains()))
                        .append('|').append(normalizeText(r.registryCode()))
                        .append('\n'));
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(sb.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    // ---- Domain Normalization & Lookalike Helpers (package-private for direct unit testing) ----

    static NormalizedDomain extractEmailDomain(String email) {
        String clean = normalizeText(email);
        int at = clean.indexOf('@');
        if (at <= 0 || at != clean.lastIndexOf('@') || at == clean.length() - 1) {
            return NormalizedDomain.invalid();
        }
        return normalizeDomain(clean.substring(at + 1));
    }

    static NormalizedDomain normalizeDomain(String rawInput) {
        String raw = normalizeText(rawInput);
        if (raw.isEmpty()) {
            return NormalizedDomain.invalid();
        }
        String candidate = raw;
        int atIdx = candidate.lastIndexOf('@');
        int schemeIdx = candidate.indexOf("://");
        if (schemeIdx >= 0) {
            candidate = candidate.substring(schemeIdx + 3);
        } else if (atIdx >= 0) {
            candidate = candidate.substring(atIdx + 1);
        }
        // Remove path, query, fragment
        for (char sep : new char[]{'/', '?', '#'}) {
            int idx = candidate.indexOf(sep);
            if (idx >= 0) {
                candidate = candidate.substring(0, idx);
            }
        }
        int userInfoIdx = candidate.indexOf('@');
        if (userInfoIdx >= 0) {
            candidate = candidate.substring(userInfoIdx + 1);
        }
        // Strip port if not IPv6 bracketed
        int colonIdx = candidate.indexOf(':');
        if (colonIdx >= 0) {
            candidate = candidate.substring(0, colonIdx);
        }
        candidate = candidate.trim().toLowerCase(Locale.ROOT);
        while (candidate.endsWith(".")) {
            candidate = candidate.substring(0, candidate.length() - 1);
        }
        while (candidate.startsWith("www.") && candidate.indexOf('.', 4) > 0) {
            candidate = candidate.substring(4);
        }
        if (candidate.isEmpty() || candidate.contains(" ") || !candidate.contains(".")) {
            return NormalizedDomain.invalid();
        }
        final String ascii;
        final String unicode;
        try {
            ascii = IDN.toASCII(candidate, IDN.ALLOW_UNASSIGNED).toLowerCase(Locale.ROOT);
            unicode = IDN.toUnicode(ascii, IDN.ALLOW_UNASSIGNED).toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException e) {
            return NormalizedDomain.invalid();
        }
        if (ascii.isEmpty() || !ascii.contains(".") || ascii.startsWith(".") || ascii.endsWith(".")
                || ascii.contains("..")) {
            return NormalizedDomain.invalid();
        }
        String[] labels = ascii.split("\\.");
        for (String label : labels) {
            if (label.isEmpty() || label.startsWith("-") || label.endsWith("-")) {
                return NormalizedDomain.invalid();
            }
            for (int i = 0; i < label.length(); i++) {
                char c = label.charAt(i);
                if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-')) {
                    return NormalizedDomain.invalid();
                }
            }
        }
        String registrable = extractRegistrableDomain(labels);
        String primaryLabel = extractPrimaryLabel(registrable);
        boolean punycode = ascii.contains("xn--");
        return new NormalizedDomain(raw, ascii, unicode, registrable, primaryLabel, punycode, true);
    }

    static boolean isPersonalWebmail(String asciiHost) {
        if (asciiHost == null || asciiHost.isBlank()) {
            return false;
        }
        String lower = asciiHost.toLowerCase(Locale.ROOT);
        if (FREE_WEBMAIL_DOMAINS.contains(lower)) {
            return true;
        }
        return FREE_WEBMAIL_DOMAINS.stream().anyMatch(provider -> lower.endsWith("." + provider));
    }

    static boolean isSameOrSubdomain(String host, String parentDomain) {
        if (host == null || parentDomain == null || host.isBlank() || parentDomain.isBlank()) {
            return false;
        }
        String h = host.toLowerCase(Locale.ROOT);
        String p = parentDomain.toLowerCase(Locale.ROOT);
        return h.equals(p) || h.endsWith("." + p);
    }

    static Optional<String> detectLookalikeReason(NormalizedDomain candidate, NormalizedDomain official) {
        if (!candidate.valid() || !official.valid()) {
            return Optional.empty();
        }
        if (isSameOrSubdomain(candidate.asciiHost(), official.asciiHost())) {
            return Optional.empty();
        }
        String offUnicodeRegistrable = toUnicodeSafe(official.registrableDomain());
        String candUnicodeRegistrable = toUnicodeSafe(candidate.registrableDomain());
        String offUnicodePrimary = extractPrimaryLabel(offUnicodeRegistrable);
        String candUnicodePrimary = extractPrimaryLabel(candUnicodeRegistrable);

        String offSkeleton = confusableSkeleton(offUnicodePrimary);
        String candSkeleton = confusableSkeleton(candUnicodePrimary);

        if (!candidate.asciiHost().equals(official.asciiHost())
                && confusableSkeleton(candUnicodeRegistrable).equals(confusableSkeleton(offUnicodeRegistrable))) {
            return Optional.of("ký tự đồng dạng / homoglyph IDN");
        }
        if (!candUnicodePrimary.equals(offUnicodePrimary)
                && candSkeleton.equals(offSkeleton)
                && offSkeleton.length() >= 4) {
            return Optional.of("ký tự đồng dạng ở tên miền chính");
        }
        if (offSkeleton.length() >= 5 && !candSkeleton.equals(offSkeleton)) {
            int maxDist = offSkeleton.length() >= 8 ? 2 : 1;
            int dist = levenshtein(candSkeleton, offSkeleton);
            if (dist <= maxDist) {
                return Optional.of("gần giống chính tả tên miền chính thức (khoảng cách ký tự = " + dist + ")");
            }
        }
        if (offSkeleton.length() >= 4 && containsBrandAffixLookalike(candSkeleton, offSkeleton)) {
            return Optional.of("ghép hậu tố/tiền tố tuyển dụng quanh tên miền thương hiệu");
        }
        return Optional.empty();
    }

    private static boolean containsBrandAffixLookalike(String candLabel, String offLabel) {
        if (!candLabel.contains(offLabel) || candLabel.equals(offLabel)) {
            return false;
        }
        String[] parts = candLabel.split("-");
        if (parts.length > 1) {
            boolean hasBrandPart = false;
            boolean hasSuspiciousAffix = false;
            for (String p : parts) {
                if (p.equals(offLabel)) {
                    hasBrandPart = true;
                } else if (IMPERSONATION_AFFIXES.contains(p)) {
                    hasSuspiciousAffix = true;
                }
            }
            if (hasBrandPart && hasSuspiciousAffix) {
                return true;
            }
        }
        for (String affix : IMPERSONATION_AFFIXES) {
            if (candLabel.equals(offLabel + affix) || candLabel.equals(affix + offLabel)) {
                return true;
            }
        }
        return false;
    }

    private static Optional<VerifiedCompanyReference> findExactCompanyReference(
            String rawCompanyName,
            List<VerifiedCompanyReference> refs) {
        String normalizedCore = normalizeCompanyCoreName(rawCompanyName);
        if (normalizedCore.isEmpty()) {
            return Optional.empty();
        }
        for (VerifiedCompanyReference ref : refs) {
            if (normalizeCompanyCoreName(ref.companyName()).equals(normalizedCore)) {
                return Optional.of(ref);
            }
        }
        return Optional.empty();
    }

    private static boolean companyNamesShareCoreIdentity(String rawCompanyName, VerifiedCompanyReference ref) {
        String candCore = normalizeCompanyCoreName(rawCompanyName);
        String refCore = normalizeCompanyCoreName(ref.companyName());
        if (candCore.isEmpty() || refCore.isEmpty()) {
            return false;
        }
        if (candCore.equals(refCore) || candCore.contains(refCore) || refCore.contains(candCore)) {
            return true;
        }
        Set<String> refKeywords = new LinkedHashSet<>();
        for (String kw : ref.brandKeywords()) {
            String norm = normalizeCompanyCoreName(kw);
            if (norm.length() >= 3) {
                refKeywords.add(norm);
            }
        }
        return refKeywords.stream().anyMatch(kw -> candCore.equals(kw) || candCore.contains(kw));
    }

    static String normalizeCompanyCoreName(String raw) {
        String ascii = stripVietnameseDiacritics(normalizeText(raw))
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9.,\\s-]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        for (String prefix : LEGAL_ENTITY_PREFIXES) {
            if (ascii.startsWith(prefix + " ")) {
                ascii = ascii.substring(prefix.length()).trim();
                break;
            }
        }
        for (String suffix : LEGAL_ENTITY_SUFFIXES) {
            if (ascii.endsWith(" " + suffix)) {
                ascii = ascii.substring(0, ascii.length() - suffix.length()).trim();
                break;
            }
        }
        return ascii.replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
    }

    private static String extractRegistrableDomain(String[] labels) {
        if (labels.length <= 2) {
            return String.join(".", labels);
        }
        String lastTwo = labels[labels.length - 2] + "." + labels[labels.length - 1];
        if (MULTI_LABEL_PUBLIC_SUFFIXES.contains(lastTwo) && labels.length >= 3) {
            return labels[labels.length - 3] + "." + lastTwo;
        }
        return lastTwo;
    }

    private static String extractPrimaryLabel(String registrableDomain) {
        if (registrableDomain == null || registrableDomain.isBlank()) {
            return "";
        }
        int dot = registrableDomain.indexOf('.');
        return dot > 0 ? registrableDomain.substring(0, dot) : registrableDomain;
    }

    private static String toUnicodeSafe(String ascii) {
        try {
            return IDN.toUnicode(ascii, IDN.ALLOW_UNASSIGNED).toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException e) {
            return ascii.toLowerCase(Locale.ROOT);
        }
    }

    private static String confusableSkeleton(String input) {
        if (input == null || input.isEmpty()) {
            return "";
        }
        String nfkc = Normalizer.normalize(input, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
        StringBuilder sb = new StringBuilder(nfkc.length());
        for (int i = 0; i < nfkc.length(); i++) {
            char c = nfkc.charAt(i);
            sb.append(switch (c) {
                case '\u0430', '\u03b1' -> 'a'; // Cyrillic а, Greek α
                case '\u0435', '\u03b5', '3' -> 'e';
                case '\u043e', '\u03bf', '0' -> 'o';
                case '\u0440', '\u03c1' -> 'p';
                case '\u0441', '\u03f2' -> 'c';
                case '\u0445', '\u03c7' -> 'x';
                case '\u0443', '\u03c5' -> 'y';
                case '\u0456', '\u03b9', '1' -> 'i';
                case '\u043a', '\u03ba' -> 'k';
                case '\u043c', '\u03bc' -> 'm';
                case '\u0442', '\u03c4' -> 't';
                case '\u0432', '\u03b2' -> 'b';
                case '\u043d', '\u03b7' -> 'h';
                case '5' -> 's';
                default -> c;
            });
        }
        return stripVietnameseDiacritics(sb.toString());
    }

    private static String stripVietnameseDiacritics(String input) {
        if (input == null || input.isEmpty()) {
            return "";
        }
        String decomposed = Normalizer.normalize(input, Normalizer.Form.NFD);
        return decomposed
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
    }

    private static int levenshtein(String a, String b) {
        int[] prev = new int[b.length() + 1];
        int[] curr = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            prev[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            curr[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            int[] tmp = prev;
            prev = curr;
            curr = tmp;
        }
        return prev[b.length()];
    }

    private static String normalizeText(String input) {
        if (input == null) {
            return "";
        }
        return input.replace('\r', ' ').replace('\n', ' ').replaceAll("\\s+", " ").trim();
    }

    // ---- Internal Context & Public DTO Records ----

    private record CachedVerification(String fingerprint, CompanyVerificationResult result) {}

    private record DomainObservation(NormalizedDomain domain, String sourceLabel) {}

    private record CompanyContext(
            Company company,
            NormalizedDomain websiteDomain,
            List<RecruiterContactSnapshot> contacts,
            int totalRecruiters,
            int approvedActiveRecruiters,
            int inactiveApprovedRecruiters,
            int pendingRecruiters,
            int rejectedRecruiters
    ) {
        CompanyProfileSnapshot toSnapshot() {
            if (company == null) {
                return null;
            }
            return new CompanyProfileSnapshot(
                    company.getId(),
                    normalizeText(company.getName()),
                    normalizeText(company.getStatus()),
                    normalizeText(company.getWebsite()),
                    websiteDomain.valid() ? websiteDomain.asciiHost() : null,
                    websiteDomain.valid() ? websiteDomain.registrableDomain() : null,
                    !normalizeText(company.getAddress()).isEmpty(),
                    totalRecruiters,
                    approvedActiveRecruiters,
                    pendingRecruiters,
                    rejectedRecruiters,
                    inactiveApprovedRecruiters,
                    contacts
            );
        }
    }

    public record NormalizedDomain(
            String raw,
            String asciiHost,
            String unicodeHost,
            String registrableDomain,
            String primaryLabel,
            boolean punycode,
            boolean valid
    ) {
        static NormalizedDomain invalid() {
            return new NormalizedDomain("", "", "", "", "", false, false);
        }
    }

    public record RecruiterContactSnapshot(
            Long userId,
            String fullName,
            String role,
            String membershipStatus,
            boolean active,
            String emailDomain,
            String registrableDomain,
            boolean personalWebmail
    ) {}

    public record CompanyProfileSnapshot(
            Long companyId,
            String companyName,
            String internalCompanyStatus,
            String websiteRaw,
            String websiteDomain,
            String websiteRegistrableDomain,
            boolean addressPresent,
            int totalRecruiters,
            int approvedActiveRecruiters,
            int pendingRecruiters,
            int rejectedRecruiters,
            int inactiveApprovedRecruiters,
            List<RecruiterContactSnapshot> recruiterContacts
    ) {}

    public record VerificationFinding(
            String code,
            String severity,
            String summary,
            String observed,
            String expectedOrReference
    ) {}

    public record VerificationRuleResult(
            String ruleId,
            String title,
            String status,
            String verificationNeeded,
            List<VerificationFinding> findings,
            String referenceSource,
            Instant checkedAt,
            String ruleVersion
    ) {}

    public record CompanyVerificationResult(
            Long jobId,
            String contextFingerprint,
            boolean staleInvalidated,
            Instant checkedAt,
            String referenceSource,
            boolean externallyVerified,
            boolean automatedDecisionAllowed,
            CompanyProfileSnapshot companyProfile,
            List<VerificationRuleResult> rules,
            String summaryStatus
    ) {}
}
