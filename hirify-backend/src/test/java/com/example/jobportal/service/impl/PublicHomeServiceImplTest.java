package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.HomeStatsResponse;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PublicHomeServiceImplTest {

    @Mock private JobRepository jobRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private PublicHomeServiceImpl publicHomeService;

    @Test
    @DisplayName("Tổng hợp thống kê việc làm, công ty APPROVED, ứng viên và số lượng theo từng danh mục")
    void getHomeStats_Success() {
        when(jobRepository.countByStatusAndCategory(eq(JobStatus.PUBLISHED), any(JobCategory.class))).thenReturn(1L);
        when(jobRepository.countByStatusAndCategory(JobStatus.PUBLISHED, JobCategory.INFORMATION_TECHNOLOGY)).thenReturn(10L);
        when(jobRepository.countByStatus(JobStatus.PUBLISHED)).thenReturn(16L);
        when(companyRepository.countByStatusIgnoreCase("APPROVED")).thenReturn(5L);
        when(userRepository.countActiveUsersByRole(RoleName.ROLE_CANDIDATE)).thenReturn(45L);

        HomeStatsResponse result = publicHomeService.getHomeStats();

        assertThat(result.getOpenJobs()).isEqualTo(16L);
        assertThat(result.getCompanies()).isEqualTo(5L);
        assertThat(result.getCandidates()).isEqualTo(45L);
        assertThat(result.getCategoryCounts().get(JobCategory.INFORMATION_TECHNOLOGY)).isEqualTo(10L);
        verify(companyRepository).countByStatusIgnoreCase("APPROVED");
        verify(companyRepository, never()).count();
    }
}
