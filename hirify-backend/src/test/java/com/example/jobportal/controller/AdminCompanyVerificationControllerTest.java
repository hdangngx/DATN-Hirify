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
import com.example.jobportal.service.HybridModerationQueue;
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

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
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
        "app.ai.hybrid-moderation.automatic-enabled=false",
        "app.ai.company-verification.source-name=H2_TEST_REGISTRY",
        "app.ai.company-verification.references[0].company-name=NovaTech Vietnam",
        "app.ai.company-verification.references[0].official-domains[0]=novatech.vn",
        "app.ai.company-verification.references[0].brand-keywords[0]=novatech"
})
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@SuppressWarnings("null")
class AdminCompanyVerificationControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository users;
    @Autowired private RoleRepository roles;
    @Autowired private CompanyRepository companies;
    @Autowired private CompanyRecruiterRepository memberships;
    @Autowired private JobRepository jobs;
    @Autowired private JobModerationAssessmentRepository assessments;

    private User admin;
    private User recruiter;
    private User candidate;
    private Company mismatchedCompany;
    private Job pendingJob;
    private String contentHash;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        contentHash = "hash-" + suffix;
        Role adminRole = roles.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        Role recruiterRole = roles.findByName(RoleName.ROLE_RECRUITER).orElseThrow();
        Role candidateRole = roles.findByName(RoleName.ROLE_CANDIDATE).orElseThrow();

        admin = users.save(User.builder().email("cv-admin-" + suffix + "@hirify.vn").password("pass").fullName("Admin").isActive(true).role(adminRole).build());
        recruiter = users.save(User.builder().email("hr-" + suffix + "@novatech-careers.vn").password("pass").fullName("Recruiter").isActive(true).role(recruiterRole).build());
        candidate = users.save(User.builder().email("cv-cand-" + suffix + "@hirify.vn").password("pass").fullName("Candidate").isActive(true).role(candidateRole).build());

        mismatchedCompany = companies.save(Company.builder()
                .name("NovaTech Vietnam")
                .website("https://novatech-careers.vn")
                .address("Hà Nội")
                .status("APPROVED")
                .build());
        memberships.save(CompanyRecruiter.builder()
                .company(mismatchedCompany)
                .recruiter(recruiter)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build());

        pendingJob = jobs.save(Job.builder()
                .title("Senior Java Engineer " + suffix)
                .description("Mô tả công việc chuẩn")
                .requirements("Java 17")
                .benefits("Bảo hiểm đầy đủ")
                .location("Hà Nội")
                .category(JobCategory.INFORMATION_TECHNOLOGY)
                .jobType(JobType.FULL_TIME)
                .status(JobStatus.PENDING_APPROVAL)
                .company(mismatchedCompany)
                .build());

        assessments.save(JobModerationAssessment.builder()
                .job(pendingJob)
                .contentHash(contentHash)
                .policyVersion(HybridModerationQueue.POLICY)
                .analysisStatus("COMPLETED")
                .message("Signal")
                .mlScore(0.18)
                .reviewPriority("STANDARD")
                .analysisVersion("0.3.0")
                .resultJson("{\"mlScore\":0.18}")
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
    @DisplayName("14. Company verification endpoints strictly require ROLE_ADMIN")
    void endpointsRequireAdminRole() throws Exception {
        String getUrl = "/api/v1/admin/moderation/jobs/" + pendingJob.getId() + "/company-verification";
        String postUrl = "/api/v1/admin/moderation/jobs/" + pendingJob.getId() + "/company-verification/refresh";

        mockMvc.perform(get(getUrl)).andExpect(status().isUnauthorized());
        mockMvc.perform(post(postUrl)).andExpect(status().isUnauthorized());

        mockMvc.perform(get(getUrl).with(SecurityMockMvcRequestPostProcessors.authentication(auth(recruiter, "ROLE_RECRUITER"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(getUrl).with(SecurityMockMvcRequestPostProcessors.authentication(auth(candidate, "ROLE_CANDIDATE"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(postUrl).with(SecurityMockMvcRequestPostProcessors.authentication(auth(recruiter, "ROLE_RECRUITER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("12 & 13. R07/R08 warnings never alter ML score, reviewPriority or job PENDING_APPROVAL status")
    void companyVerificationNeverAltersMlScoreOrJobStatus() throws Exception {
        mockMvc.perform(get("/api/v1/admin/moderation/jobs/{id}/company-verification", pendingJob.getId())
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.summaryStatus").value("NEEDS_REVIEW"))
                .andExpect(jsonPath("$.data.automatedDecisionAllowed").value(false))
                .andExpect(jsonPath("$.data.referenceSource").value("H2_TEST_REGISTRY"))
                .andExpect(jsonPath("$.data.rules[0].ruleId").value("R07"))
                .andExpect(jsonPath("$.data.rules[0].status").value("NEEDS_REVIEW"))
                .andExpect(jsonPath("$.data.rules[1].ruleId").value("R08"))
                .andExpect(jsonPath("$.data.rules[1].status").value("NEEDS_REVIEW"));

        mockMvc.perform(post("/api/v1/admin/moderation/jobs/{id}/company-verification/refresh", pendingJob.getId())
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.jobId").value(pendingJob.getId()));

        mockMvc.perform(get("/api/v1/admin/moderation/jobs/{id}/company-verification", 99999999L)
                        .with(SecurityMockMvcRequestPostProcessors.authentication(auth(admin, "ROLE_ADMIN"))))
                .andExpect(status().isNotFound());

        Job reloadedJob = jobs.findById(pendingJob.getId()).orElseThrow();
        assertThat(reloadedJob.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);

        var latestAssessment = assessments.findFirstByJob_IdAndContentHashOrderByIdDesc(pendingJob.getId(), contentHash).orElseThrow();
        assertThat(latestAssessment.getMlScore()).isEqualTo(0.18);
        assertThat(latestAssessment.getReviewPriority()).isEqualTo("STANDARD");
    }
}
