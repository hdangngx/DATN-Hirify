package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.SecurityTransformerScannerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.HashSet;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class AdminServiceImplModerationTest {

    @Mock private SkillRepository skillRepository;
    @Mock private UserRepository userRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private ChatSessionRepository chatSessionRepository;
    @Mock private ChatMessageRepository chatMessageRepository;
    @Mock private SecurityTransformerScannerService securityScannerService;

    @InjectMocks
    private AdminServiceImpl adminService;

    private Company sampleCompany;
    private Job sampleJob;

    @BeforeEach
    void setUp() {
        sampleCompany = Company.builder()
                .id(1L)
                .name("Công ty Đa cấp Nghi vấn")
                .description("Tuyển việc nhẹ lương cao nạp cọc")
                .status("PENDING")
                .build();

        sampleJob = Job.builder()
                .id(10L)
                .title("Tuyển dụng nhân viên nạp tiền")
                .description("Công việc nạp tiền rút tiền nhanh")
                .status(JobStatus.PENDING_APPROVAL)
                .company(sampleCompany)
                .skills(new HashSet<>())
                .build();
    }

    @Test
    @DisplayName("2.1a. getJobs (AdminJobs.jsx) - Tích hợp nhãn cảnh báo AI, điểm tin cậy trustScore và riskLevel cho tin tuyển dụng")
    void getJobs_CalculatesAiWarningAndTrustScoreForAdmin() {
        // Arrange
        when(jobRepository.searchForAdmin(any(), anyString(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleJob)));

        // Mô phỏng AI Scanner phát hiện từ khóa nghi vấn (SUSPICIOUS score = 0.65 => trustScore = (1 - 0.65)*100 = 35%)
        SecurityTransformerScannerService.SecurityResult suspiciousResult =
                new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SUSPICIOUS,
                        0.65,
                        "Nội dung nghi vấn (Từ khóa Spam/Lừa đảo). Chờ Admin duyệt."
                );
        when(securityScannerService.scanContent(anyString(), eq(null))).thenReturn(suspiciousResult);

        // Act
        Page<JobResponse> resultPage = adminService.getJobs("ALL", null, 0, 10);

        // Assert
        assertThat(resultPage).isNotNull();
        assertThat(resultPage.getContent()).hasSize(1);

        JobResponse response = resultPage.getContent().get(0);
        assertThat(response.getRiskLevel()).isEqualTo("SUSPICIOUS");
        assertThat(response.getTrustScore()).isEqualTo(35.0);
        assertThat(response.getAiWarning()).contains("Từ khóa Spam/Lừa đảo");
    }

    @Test
    @DisplayName("2.1b. getAllCompanies (AdminCompanies.jsx) - Tích hợp điểm tin cậy và cảnh báo AI cho danh sách Công ty Quản trị")
    void getAllCompanies_CalculatesTrustScoreAndRiskLevelForAdminCompanies() {
        // Arrange
        when(companyRepository.searchForAdmin(anyString(), anyString(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleCompany)));
        when(jobRepository.countByCompanyIdAndStatus(1L, JobStatus.PUBLISHED)).thenReturn(0L);

        // Mô phỏng AI Scanner xác nhận công ty an toàn (SAFE score = 0.05 => trustScore = 95%)
        SecurityTransformerScannerService.SecurityResult safeResult =
                new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SAFE,
                        0.05,
                        "CV/Bài đăng an toàn."
                );
        when(securityScannerService.scanContent(anyString(), eq(null))).thenReturn(safeResult);

        // Act
        Page<CompanyPublicResponse> resultPage = adminService.getAllCompanies(null, null, 0, 10);

        // Assert
        assertThat(resultPage).isNotNull();
        assertThat(resultPage.getContent()).hasSize(1);

        CompanyPublicResponse response = resultPage.getContent().get(0);
        assertThat(response.getRiskLevel()).isEqualTo("SAFE");
        assertThat(response.getTrustScore()).isEqualTo(95.0);
        assertThat(response.getAiWarning()).isEqualTo("CV/Bài đăng an toàn.");
    }
}