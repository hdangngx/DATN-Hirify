package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CandidateProfileRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.ResumeRepository;
import com.example.jobportal.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.Page;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

class ApplicationServiceMyAppsRegressionTest {

    @Test
    @DisplayName("getMyApplications returns empty page instead of 404 when new candidate has no profile yet")
    void returnsEmptyPageWhenCandidateProfileMissing() {
        UserRepository users = Mockito.mock(UserRepository.class);
        CandidateProfileRepository profiles = Mockito.mock(CandidateProfileRepository.class);
        CompanyRecruiterRepository memberships = Mockito.mock(CompanyRecruiterRepository.class);
        JobRepository jobs = Mockito.mock(JobRepository.class);
        ResumeRepository resumes = Mockito.mock(ResumeRepository.class);
        ApplicationRepository applications = Mockito.mock(ApplicationRepository.class);

        ApplicationServiceImpl service = new ApplicationServiceImpl(
                users, profiles, memberships, jobs, resumes, applications);

        User candidate = User.builder().id(999L).email("new-cand@hirify.vn").build();
        when(users.findByEmail("new-cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(profiles.findByUserId(999L)).thenReturn(Optional.empty());

        Page<ApplicationHistoryResponse> page = service.getMyApplications("new-cand@hirify.vn", 0, 5);

        assertThat(page).isNotNull();
        assertThat(page.getContent()).isEmpty();
        assertThat(page.getTotalElements()).isZero();
    }
}
