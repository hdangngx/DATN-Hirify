package com.example.jobportal.controller;

import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobModerationAssessment;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.JobType;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobModerationAssessmentRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.RoleRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.HybridModerationClient;
import com.example.jobportal.service.HybridModerationQueue;
import com.example.jobportal.service.HybridModerationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.upload.resume-dir=target/test-uploads/resumes",
        "spring.data.redis.host=127.0.0.1",
        "spring.data.redis.port=16379",
        "app.ai.moderation.enabled=false",
        "app.ai.hybrid-moderation.enabled=false",
        "app.ai.hybrid-moderation.automatic-enabled=false"
})
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@SuppressWarnings("null")
class AdminHybridModerationControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository users;
    @Autowired private RoleRepository roles;
    @Autowired private CompanyRepository companies;
    @Autowired private CompanyRecruiterRepository memberships;
    @Autowired private JobRepository jobs;
    @Autowired private JobModerationAssessmentRepository assessments;
    @Autowired private ObjectMapper mapper;

    private User admin;
    private User recruiter;
    private User candidate;
    private Job pendingHighJob;
    private Job pendingNoAssessmentJob;

    @BeforeEach
    void setUp() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Role adminRole = roles.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        Role recruiterRole = roles.findByName(RoleName.ROLE_RECRUITER).orElseThrow();
        Role candidateRole = roles.findByName(RoleName.ROLE_CANDIDATE).orElseThrow();

        admin = users.save(User.builder().email("hybrid-admin-" + suffix + "@hirify.vn").password("pass").fullName("Admin").isActive(true).role(adminRole).build());
        recruiter = users.save(User.builder().email("hybrid-hr-" + suffix + "@hirify.vn").password("pass").fullName("Main HR").phoneNumber("0909123456").isActive(true).role(recruiterRole).build());
        candidate = users.save(User.builder().email("hybrid-cand-" + suffix + "@hirify.vn").password("pass").fullName("Candidate").isActive(true).role(candidateRole).build());

        Company company = companies.save(Company.builder().name("Hybrid Co " + suffix).status("APPROVED").website("https://hybrid.example").address("TP.HCM").build());
        memberships.save(CompanyRecruiter.builder().company(company).recruiter(recruiter).role(CompanyRecruiterRole.MAIN_HR).status(CompanyRecruiterStatus.APPROVED).build());

        pendingHighJob = jobs.save(Job.builder()
                .title("Hybrid High Job " + suffix)
                .description("Yêu cầu đóng phí giữ chỗ")
                .requirements("Không")
                .benefits("Hoa hồng")
                .location("Hà Nội")
                .category(JobCategory.BUSINESS)
                .jobType(JobType.FULL_TIME)
                .status(JobStatus.PENDING_APPROVAL)
                .company(company)
                .build());

        pendingNoAssessmentJob = jobs.save(Job.builder()
                .title("Hybrid Unanalyzed Job " + suffix)
                .description("Backend Java Spring Boot")
                .requirements("Java 17")
                .benefits("Thưởng")
                .location("Đà Nẵng")
                .category(JobCategory.INFORMATION_TECHNOLOGY)
                .jobType(JobType.FULL_TIME)
                .status(JobStatus.PENDING_APPROVAL)
                .company(company)
                .build());

        String validText = String.join("\n",
                pendingHighJob.getTitle(), pendingHighJob.getDescription(),
                pendingHighJob.getRequirements(), pendingHighJob.getBenefits()).strip();
        String validHash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(validText.getBytes(StandardCharsets.UTF_8)));

        var modelInfo = new HybridModerationClient.ModelInfo(
                "FacebookAI/xlm-roberta-base", "xlm-roberta-base", 3, 256, 0.5,
                "weighted_softmax_uncalibrated", "EXPLORATORY_EN_TRAINED_VI_UNVALIDATED", "mps"
        );
        var assessmentPayload = new HybridModerationClient.Assessment(
                "0.3.0", 0.91, "WINDOW_SIGNAL_FOR_REVIEW", 1, 80, 78, true, modelInfo,
                "vi-text-rules-0.1.0",
                List.of(new HybridModerationClient.RuleHit("R01", "HIGH", "Phát hiện yêu cầu đóng phí", "Kiểm tra thu phí", 1)),
                "HIGH", List.of("R01"), "hybrid-queue-0.1.0"
        );

        assessments.save(JobModerationAssessment.builder()
                .job(pendingHighJob)
                .contentHash(validHash)
                .policyVersion(HybridModerationQueue.POLICY)
                .analysisStatus("COMPLETED")
                .message("Experimental review signal only.")
                .mlScore(0.91)
                .reviewPriority("HIGH")
                .analysisVersion("0.3.0")
                .resultJson(mapper.writeValueAsString(assessmentPayload))
                .createdAt(LocalDateTime.now())
                .build());

        // Legacy / stale hash assessment on pendingNoAssessmentJob must NOT surface as current
        assessments.save(JobModerationAssessment.builder()
                .job(pendingNoAssessmentJob)
                .contentHash("stale-hash")
                .policyVersion("legacy")
                .analysisStatus("COMPLETED")
                .message("Legacy")
                .mlScore(0.99)
                .reviewPriority("HIGH")
                .analysisVersion("0.1.0")
                .resultJson(mapper.writeValueAsString(assessmentPayload))
                .createdAt(LocalDateTime.now())
                .build());
    }

    private UsernamePasswordAuthenticationToken auth(User user, String role) {
        UserPrincipal principal = UserPrincipal.builder()
                .id(user.getId())
                .email(user.getEmail())
                .password(user.getPassword())
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority(role)))
                .build();
        return new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
    }

    @Test
    @DisplayName("Only ROLE_ADMIN can access hybrid moderation list, summary, detail and analyze endpoints")
    void adminHybridEndpointsEnforceRbac() throws Exception {
        for (String endpoint : List.of(
                "/api/v1/admin/moderation/jobs/hybrid",
                "/api/v1/admin/moderation/jobs/hybrid/summary",
                "/api/v1/admin/moderation/jobs/hybrid/" + pendingHighJob.getId(),
                "/api/v1/admin/moderation/jobs/" + pendingHighJob.getId() + "/hybrid")) {
            mockMvc.perform(get(endpoint)).andExpect(status().isUnauthorized());
            mockMvc.perform(get(endpoint).with(SecurityMockMvcRequestPostProcessors.authentication(auth(recruiter, "ROLE_RECRUITER"))))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get(endpoint).with(SecurityMockMvcRequestPostProcessors.authentication(auth(candidate, "ROLE_CANDIDATE"))))
                    .andExpect(status().isForbidden());
        }
        mockMvc.perform(post("/api/v1/admin/moderation/jobs/{id}/hybrid", pendingHighJob.getId())
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(recruiter, "ROLE_RECRUITER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("List, summary and detail endpoints return exact current-hash data and ignore legacy/stale rows")
    void adminHybridListSummaryAndDetailWorkEndToEndOnH2() throws Exception {
        mockMvc.perform(get("/api/v1/admin/moderation/jobs/hybrid")
                        .param("status", "PENDING_APPROVAL")
                        .param("priority", "HIGH")
                        .param("keyword", pendingHighJob.getTitle())
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.page.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(pendingHighJob.getId()))
                .andExpect(jsonPath("$.data.content[0].contact.email").value(recruiter.getEmail()))
                .andExpect(jsonPath("$.data.content[0].hybrid.analysisStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.data.content[0].hybrid.reviewPriority").value("HIGH"))
                .andExpect(jsonPath("$.data.content[0].hybrid.ruleHitCount").value(1))
                .andExpect(jsonPath("$.data.content[0].hybrid.manualReviewRequired").value(true))
                .andExpect(jsonPath("$.data.content[0].hybrid.automatedActionAllowed").value(false));

        mockMvc.perform(get("/api/v1/admin/moderation/jobs/hybrid/{id}", pendingNoAssessmentJob.getId())
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hybrid.analysisStatus").value("DISABLED"))
                .andExpect(jsonPath("$.data.hybrid.reviewPriority").doesNotExist())
                .andExpect(jsonPath("$.data.hybrid.mlScore").doesNotExist());

        mockMvc.perform(get("/api/v1/admin/moderation/jobs/hybrid/summary")
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.pendingApprovalCount").isNumber())
                .andExpect(jsonPath("$.data.highPriorityCount").value(1))
                .andExpect(jsonPath("$.data.hybridEnabled").value(false));
    }
}
