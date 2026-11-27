package com.example.jobportal.service;

import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.service.CompanyReferenceSource.VerifiedCompanyReference;
import com.example.jobportal.service.CompanyVerificationService.CompanyVerificationResult;
import com.example.jobportal.service.CompanyVerificationService.NormalizedDomain;
import com.example.jobportal.service.CompanyVerificationService.VerificationRuleResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

class CompanyVerificationServiceTest {

    private static CompanyVerificationService buildService(
            JobRepository jobRepo,
            CompanyRecruiterRepository membershipRepo,
            AtomicReference<List<VerifiedCompanyReference>> refsHolder,
            String sourceName) {
        CompanyReferenceSource refSource = new CompanyReferenceSource() {
            @Override
            public List<VerifiedCompanyReference> findAll() {
                return refsHolder.get();
            }

            @Override
            public String sourceName() {
                return sourceName;
            }

            @Override
            public Instant updatedAt() {
                return Instant.parse("2026-11-28T00:00:00Z");
            }
        };
        return new CompanyVerificationService(jobRepo, membershipRepo, refSource);
    }

    private static User user(long id, String email, boolean active) {
        return User.builder().id(id).email(email).fullName("HR User " + id).isActive(active).password("x").build();
    }

    private static Company company(long id, String name, String website, String status) {
        return Company.builder()
                .id(id)
                .name(name)
                .website(website)
                .address("Tầng 5, Quận 1, TP.HCM")
                .status(status)
                .build();
    }

    private static CompanyRecruiter membership(long id, Company c, User u, CompanyRecruiterRole role, CompanyRecruiterStatus status) {
        return CompanyRecruiter.builder().id(id).company(c).recruiter(u).role(role).status(status).build();
    }

    private static Job pendingJob(long id, Company c) {
        return Job.builder().id(id).title("Backend Engineer").status(JobStatus.PENDING_APPROVAL).company(c).build();
    }

    private static VerificationRuleResult rule(CompanyVerificationResult result, String ruleId) {
        return result.rules().stream()
                .filter(r -> ruleId.equals(r.ruleId()))
                .findFirst()
                .orElseThrow();
    }

    @Test
    @DisplayName("1. Consistent company and approved HR domain yield NO_CONFLICT_FOUND")
    void consistentCompanyAndRecruiterYieldsNoConflict() {
        var refs = new AtomicReference<>(List.of(new VerifiedCompanyReference(
                "Công ty Cổ phần NovaTech Việt Nam",
                List.of("novatech.vn"),
                List.of("novatech"),
                "0312345678",
                "TEST_REGISTRY"
        )));
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "TEST_REGISTRY");
        Company c = company(10L, "Công ty Cổ phần NovaTech Việt Nam", "https://www.novatech.vn/careers", "APPROVED");
        Job j = pendingJob(100L, c);
        List<CompanyRecruiter> members = List.of(
                membership(1L, c, user(20L, "tuyendung@novatech.vn", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)
        );

        CompanyVerificationResult res = service.evaluateContext(j, c, members, false);

        assertThat(rule(res, "R07").status()).isEqualTo("NO_CONFLICT_FOUND");
        assertThat(rule(res, "R08").status()).isEqualTo("NO_CONFLICT_FOUND");
        assertThat(res.summaryStatus()).isEqualTo("NO_CONFLICT_FOUND");
        assertThat(res.automatedDecisionAllowed()).isFalse();
        assertThat(j.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
    }

    @Test
    @DisplayName("2. Missing or unapproved HR membership triggers NEEDS_REVIEW in R07")
    void invalidRecruiterMembershipTriggersNeedsReview() {
        var refs = new AtomicReference<List<VerifiedCompanyReference>>(List.of());
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "NONE");
        Company c = company(11L, "Alpha Solutions", "https://alphasolutions.vn", "APPROVED");
        Job j = pendingJob(101L, c);
        List<CompanyRecruiter> members = List.of(
                membership(2L, c, user(21L, "pending@alphasolutions.vn", true), CompanyRecruiterRole.HR, CompanyRecruiterStatus.PENDING)
        );

        CompanyVerificationResult res = service.evaluateContext(j, c, members, false);

        assertThat(rule(res, "R07").status()).isEqualTo("NEEDS_REVIEW");
        assertThat(rule(res, "R07").findings()).extracting("code").contains("NO_APPROVED_ACTIVE_RECRUITER");
        assertThat(rule(res, "R08").status()).isEqualTo("NOT_EVALUATED");
    }

    @Test
    @DisplayName("3. Email or website domain contradicting verified reference triggers NEEDS_REVIEW")
    void conflictingDomainAgainstVerifiedReferenceTriggersNeedsReview() {
        var refs = new AtomicReference<>(List.of(new VerifiedCompanyReference(
                "Công ty Cổ phần NovaTech",
                List.of("novatech.vn"),
                List.of("novatech"),
                null,
                "TEST_REGISTRY"
        )));
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "TEST_REGISTRY");
        Company c = company(12L, "Công ty Cổ phần NovaTech", "https://unverified-portal.example", "APPROVED");
        Job j = pendingJob(102L, c);
        List<CompanyRecruiter> members = List.of(
                membership(3L, c, user(22L, "hr@otherdomain.example", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)
        );

        CompanyVerificationResult res = service.evaluateContext(j, c, members, false);

        assertThat(rule(res, "R07").status()).isEqualTo("NEEDS_REVIEW");
        assertThat(rule(res, "R07").findings()).extracting("code").contains("EMAIL_WEBSITE_DOMAIN_MISMATCH", "VERIFIED_PROFILE_WEBSITE_CONFLICT");
        assertThat(rule(res, "R08").status()).isEqualTo("NEEDS_REVIEW");
        assertThat(rule(res, "R08").findings()).extracting("code").contains("DECLARED_IDENTITY_DOMAIN_MISMATCH");
    }

    @Test
    @DisplayName("4. Lookalike domains (brand-affix, typosquat, Cyrillic homoglyph) trigger R08 NEEDS_REVIEW when reference exists")
    void lookalikeDomainsTriggerR08NeedsReview() {
        var refs = new AtomicReference<>(List.of(new VerifiedCompanyReference(
                "NovaTech Group",
                List.of("novatech.vn"),
                List.of("novatech"),
                null,
                "TEST_REGISTRY"
        )));
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "TEST_REGISTRY");

        // Brand affix
        Company affixCompany = company(13L, "NovaTech Tuyển Dụng", "https://novatech-careers.vn", "PENDING");
        var resAffix = service.evaluateContext(pendingJob(103L, affixCompany), affixCompany,
                List.of(membership(4L, affixCompany, user(23L, "hr@novatech-careers.vn", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)),
                false);
        assertThat(rule(resAffix, "R08").status()).isEqualTo("NEEDS_REVIEW");
        assertThat(rule(resAffix, "R08").findings()).extracting("code").contains("DOMAIN_LOOKALIKE_DETECTED");

        // Cyrillic 'а' homoglyph IDN
        Company homoglyphCompany = company(14L, "Fake NovaTech", "https://nov\u0430tech.vn", "PENDING");
        var resHomoglyph = service.evaluateContext(pendingJob(104L, homoglyphCompany), homoglyphCompany,
                List.of(membership(5L, homoglyphCompany, user(24L, "hr@gmail.com", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)),
                false);
        assertThat(rule(resHomoglyph, "R08").status()).isEqualTo("NEEDS_REVIEW");
        assertThat(rule(resHomoglyph, "R08").findings()).extracting("code").contains("DOMAIN_LOOKALIKE_DETECTED");
    }

    @Test
    @DisplayName("5. Valid HR using Gmail or Outlook personal webmail is NEVER flagged as fraud or impersonation")
    void personalWebmailRecruiterIsNeverFlaggedAsFraud() {
        var refs = new AtomicReference<>(List.of(new VerifiedCompanyReference(
                "Công ty TNHH Sao Mai",
                List.of("saomai.com.vn"),
                List.of("saomai"),
                null,
                "TEST_REGISTRY"
        )));
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "TEST_REGISTRY");
        Company c = company(15L, "Công ty TNHH Sao Mai", "https://saomai.com.vn", "APPROVED");
        Job j = pendingJob(105L, c);
        List<CompanyRecruiter> members = List.of(
                membership(6L, c, user(25L, "saomai.hr@gmail.com", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED),
                membership(7L, c, user(26L, "tuyendung.saomai@outlook.com", true), CompanyRecruiterRole.HR, CompanyRecruiterStatus.APPROVED)
        );

        CompanyVerificationResult res = service.evaluateContext(j, c, members, false);

        assertThat(rule(res, "R07").status()).isEqualTo("NO_CONFLICT_FOUND");
        assertThat(rule(res, "R08").status()).isEqualTo("NO_CONFLICT_FOUND");
        assertThat(res.summaryStatus()).isNotEqualTo("NEEDS_REVIEW");
    }

    @Test
    @DisplayName("6 & 7. Missing website returns INSUFFICIENT_DATA for R07 and NOT_EVALUATED without reference")
    void missingWebsiteAndNoReferenceReturnInsufficientOrNotEvaluated() {
        var refs = new AtomicReference<List<VerifiedCompanyReference>>(List.of());
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "NONE");
        Company c = company(16L, "Công ty TNHH Minh Đức", "", "APPROVED");
        Job j = pendingJob(106L, c);
        List<CompanyRecruiter> members = List.of(
                membership(8L, c, user(27L, "minhduc@gmail.com", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)
        );

        CompanyVerificationResult res = service.evaluateContext(j, c, members, false);

        assertThat(rule(res, "R07").status()).isEqualTo("INSUFFICIENT_DATA");
        assertThat(rule(res, "R08").status()).isEqualTo("NOT_EVALUATED");
        assertThat(res.referenceSource()).isEqualTo("NONE");
        assertThat(res.externallyVerified()).isFalse();
    }

    @Test
    @DisplayName("8. Moderately similar company name with distinct non-lookalike domain is NOT flagged as impersonation")
    void similarCompanyNameWithoutImpersonationEvidenceIsNotFlagged() {
        var refs = new AtomicReference<>(List.of(new VerifiedCompanyReference(
                "Công ty Cổ phần Minh An Tech",
                List.of("minhantech.vn"),
                List.of("minhantech"),
                null,
                "TEST_REGISTRY"
        )));
        var service = buildService(Mockito.mock(JobRepository.class), Mockito.mock(CompanyRecruiterRepository.class), refs, "TEST_REGISTRY");
        Company c = company(17L, "Công ty Cổ phần Minh An Logistics", "https://minhan-logistics.vn", "APPROVED");
        Job j = pendingJob(107L, c);
        List<CompanyRecruiter> members = List.of(
                membership(9L, c, user(28L, "hr@minhan-logistics.vn", true), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)
        );

        CompanyVerificationResult res = service.evaluateContext(j, c, members, false);

        assertThat(rule(res, "R07").status()).isEqualTo("NO_CONFLICT_FOUND");
        assertThat(rule(res, "R08").status()).isEqualTo("NOT_EVALUATED");
        assertThat(res.summaryStatus()).isNotEqualTo("NEEDS_REVIEW");
    }

    @Test
    @DisplayName("9. Domain normalization handles subdomains, uppercase, ports, ccTLDs and IDN Punycode cleanly")
    void domainNormalizationHandlesSubdomainsAndIdn() {
        NormalizedDomain sub = CompanyVerificationService.normalizeDomain("https://CAREERS.NovaTech.COM.VN:8443/jobs?open=1");
        assertThat(sub.valid()).isTrue();
        assertThat(sub.asciiHost()).isEqualTo("careers.novatech.com.vn");
        assertThat(sub.registrableDomain()).isEqualTo("novatech.com.vn");
        assertThat(CompanyVerificationService.isSameOrSubdomain(sub.asciiHost(), "novatech.com.vn")).isTrue();

        NormalizedDomain idnUnicode = CompanyVerificationService.normalizeDomain("https://côngtya.vn/tuyen-dung");
        NormalizedDomain idnPuny = CompanyVerificationService.normalizeDomain("hr@xn--cngtya-ixa.vn");
        assertThat(idnUnicode.valid()).isTrue();
        assertThat(idnUnicode.punycode()).isTrue();
        assertThat(idnUnicode.asciiHost()).isEqualTo("xn--cngtya-ixa.vn");
        assertThat(idnUnicode.asciiHost()).isEqualTo(idnPuny.asciiHost());
    }

    @Test
    @DisplayName("10 & 11. Updating company profile or HR membership invalidates verification fingerprint without touching XLM-R")
    void updatingCompanyOrMembershipInvalidatesFingerprintOnly() {
        JobRepository jobRepo = Mockito.mock(JobRepository.class);
        CompanyRecruiterRepository memberRepo = Mockito.mock(CompanyRecruiterRepository.class);
        var refs = new AtomicReference<List<VerifiedCompanyReference>>(List.of());
        var service = buildService(jobRepo, memberRepo, refs, "NONE");

        Company c = company(18L, "Beta Software", "https://betasoft.vn", "APPROVED");
        Job j = pendingJob(108L, c);
        User hrUser = user(29L, "hr@betasoft.vn", true);
        CompanyRecruiter cr = membership(10L, c, hrUser, CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED);

        when(jobRepo.findWithCompanyById(108L)).thenReturn(Optional.of(j));
        when(memberRepo.findWithRecruiterByCompanyIds(List.of(18L))).thenReturn(List.of(cr));

        CompanyVerificationResult first = service.verifyJob(108L);
        CompanyVerificationResult cached = service.verifyJob(108L);
        assertThat(cached.contextFingerprint()).isEqualTo(first.contextFingerprint());
        assertThat(cached.staleInvalidated()).isFalse();

        // Simulate company website update -> fingerprint changes automatically
        c.setWebsite("https://wrongdomain.vn");
        CompanyVerificationResult afterCompanyUpdate = service.verifyJob(108L);
        assertThat(afterCompanyUpdate.contextFingerprint()).isNotEqualTo(first.contextFingerprint());
        assertThat(afterCompanyUpdate.staleInvalidated()).isTrue();
        assertThat(rule(afterCompanyUpdate, "R07").status()).isEqualTo("NEEDS_REVIEW");

        // Restore website, then simulate HR membership revoked -> NEEDS_REVIEW again
        c.setWebsite("https://betasoft.vn");
        CompanyVerificationResult restored = service.verifyJob(108L);
        assertThat(rule(restored, "R07").status()).isEqualTo("NO_CONFLICT_FOUND");

        cr.setStatus(CompanyRecruiterStatus.REJECTED);
        CompanyVerificationResult afterHrRevoke = service.verifyJob(108L);
        assertThat(afterHrRevoke.staleInvalidated()).isTrue();
        assertThat(afterHrRevoke.contextFingerprint()).isNotEqualTo(restored.contextFingerprint());
        assertThat(rule(afterHrRevoke, "R07").status()).isEqualTo("NEEDS_REVIEW");
        assertThat(j.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
    }
}
