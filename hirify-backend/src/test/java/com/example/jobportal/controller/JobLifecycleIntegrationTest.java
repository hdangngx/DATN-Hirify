package com.example.jobportal.controller;

import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SuppressWarnings("null")
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:lifecycle;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "app.ai.moderation.enabled=false", "app.ai.gemini.api-key=", "app.ai.openai.api-key=",
        "app.upload.resume-dir=target/test-uploads/resumes"
})
@ActiveProfiles("dev")
@AutoConfigureMockMvc
class JobLifecycleIntegrationTest {
    private static final String COMPANY = "/api/v1/recruiter/companies/1/jobs";
    private static final String PAYLOAD = """
            {"title":"Lifecycle engineer","description":"%s","location":"Hanoi",
             "category":"OTHER","jobType":"FULL_TIME"}
            """;
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;
    @Autowired JwtTokenProvider jwt;

    private String token(String role) {
        return "Bearer " + jwt.generateAccessToken(role + "@gmail.com");
    }

    private long job(JobStatus status, long company) {
        var title = java.util.UUID.randomUUID().toString();
        db.update("insert into jobs(title, description, status, company_id) values (?, 'Original', ?, ?)",
                title, status.name(), company);
        return db.queryForObject("select id from jobs where title=?", Long.class, title);
    }

    @Test
    void rejectionCommitsAfterErrorAndRejectedEditsKeepOriginalContent() throws Exception {
        String bad = PAYLOAD.formatted("casino");
        mvc.perform(post(COMPANY).header("Authorization", token("recruiter"))
                        .contentType("application/json").content(bad)).andExpect(status().isBadRequest());
        assertThat(db.queryForObject("select count(*) from jobs where title='Lifecycle engineer' and status='REJECTED'",
                Integer.class)).isOne();

        long id = job(JobStatus.PUBLISHED, 1);
        mvc.perform(put(COMPANY + "/" + id).header("Authorization", token("recruiter"))
                        .contentType("application/json").content(bad)).andExpect(status().isBadRequest());
        assertThat(db.queryForObject("select status from jobs where id=?", String.class, id)).isEqualTo("REJECTED");
        assertThat(db.queryForObject("select description from jobs where id=?", String.class, id)).isEqualTo("Original");
        mvc.perform(put(COMPANY + "/" + id).header("Authorization", token("recruiter"))
                        .contentType("application/json").content(PAYLOAD.formatted("Corrected description")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING_APPROVAL"));
    }

    @ParameterizedTest
    @EnumSource(JobStatus.class)
    void enforceLifecycleAcrossBothAdminAndRecruiterRoutes(JobStatus initial) throws Exception {
        long id = job(initial, 1);
        String url = COMPANY + "/" + id;
        mvc.perform(get(url).header("Authorization", token("recruiter")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value(initial.name()));
        var visibility = initial == JobStatus.PUBLISHED ? status().isOk() : status().isNotFound();
        mvc.perform(get("/api/v1/jobs/" + id)).andExpect(visibility);
        for (String prefix : new String[]{"/api/v1/candidate", "/api/v1"}) {
            mvc.perform(get(prefix + "/recommendations/jobs/" + id).header("Authorization", token("candidate")))
                    .andExpect(visibility);
        }
        var reopened = mvc.perform(patch(url + "/publish").header("Authorization", token("recruiter")));
        if (initial == JobStatus.CLOSED) {
            reopened.andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING_APPROVAL"));
        } else {
            reopened.andExpect(status().isBadRequest());
        }
        for (String prefix : new String[]{"/api/v1/admin", "/api/v1/admin/moderation"}) {
            for (String action : new String[]{"approve", "reject"}) {
                long reviewId = job(initial, 1);
                var review = mvc.perform(patch(prefix + "/jobs/" + reviewId + "/" + action)
                        .header("Authorization", token("admin")));
                if (initial == JobStatus.PENDING_APPROVAL
                        || (initial == JobStatus.PUBLISHED && action.equals("reject"))) {
                    review.andExpect(status().isOk()).andExpect(jsonPath("$.data.status")
                            .value(action.equals("approve") ? "PUBLISHED" : "REJECTED"));
                } else {
                    review.andExpect(status().isBadRequest());
                }
            }
        }
        long closeId = job(initial, 1);
        var close = mvc.perform(patch(COMPANY + "/" + closeId + "/close").header("Authorization", token("recruiter")));
        if (initial == JobStatus.CLOSED || initial == JobStatus.REJECTED) {
            close.andExpect(status().isBadRequest());
        } else {
            close.andExpect(status().isOk());
            assertThat(db.queryForObject("select status from jobs where id=?", String.class, closeId)).isEqualTo("CLOSED");
        }
    }

    @Test
    void recruiterCanDeleteJob() throws Exception {
        long id = job(JobStatus.PENDING_APPROVAL, 1);
        mvc.perform(delete(COMPANY + "/" + id).header("Authorization", token("recruiter")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Xóa tin tuyển dụng thành công"));
        assertThat(db.queryForObject("select count(*) from jobs where id=?", Integer.class, id)).isZero();
    }

    @Test
    void closingJobHidesPreviouslyCachedCandidateMatch() throws Exception {
        long id = job(JobStatus.PUBLISHED, 1);
        String detail = "/api/v1/candidate/recommendations/jobs/" + id;
        mvc.perform(get(detail).header("Authorization", token("candidate"))).andExpect(status().isOk());
        mvc.perform(patch(COMPANY + "/" + id + "/close").header("Authorization", token("recruiter")))
                .andExpect(status().isOk());
        mvc.perform(get(detail).header("Authorization", token("candidate"))).andExpect(status().isNotFound());
    }

    @Test
    void privateDetailsRequireRecruiterMembershipAndCompanyOwnership() throws Exception {
        db.update("insert into companies(name) values ('Other employer')");
        long other = db.queryForObject("select id from companies where name='Other employer'", Long.class);
        long id = job(JobStatus.DRAFT, other);
        mvc.perform(get(COMPANY + "/" + id)).andExpect(status().isUnauthorized());
        mvc.perform(get(COMPANY + "/" + id).header("Authorization", token("candidate"))).andExpect(status().isForbidden());
        mvc.perform(get(COMPANY + "/" + id).header("Authorization", token("recruiter"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/recruiter/companies/" + other + "/jobs/" + id)
                .header("Authorization", token("recruiter"))).andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/admin/jobs/" + id + "/approve")
                .header("Authorization", token("recruiter"))).andExpect(status().isForbidden());
    }
}
