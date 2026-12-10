package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.CompanyJoinRequestResponse;
import com.example.jobportal.dto.response.CompanyMembershipResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class RecruiterCompanyServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private RecruiterCompanyServiceImpl recruiterCompanyService;

    private User mainHr;
    private User hrMember;
    private Company company;
    private CompanyRecruiter mainMembership;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(recruiterCompanyService, "notificationService", notificationService);

        mainHr = User.builder().id(1L).email("main@fpt.vn").fullName("Main HR").build();
        hrMember = User.builder().id(2L).email("hr2@fpt.vn").fullName("HR 2").build();
        company = Company.builder().id(10L).name("FPT Software").status("PENDING").build();
        mainMembership = CompanyRecruiter.builder()
                .id(100L)
                .recruiter(mainHr)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();
    }

    @Test
    @DisplayName("Tạo công ty mới đặt trạng thái PENDING và gán người tạo làm MAIN_HR")
    void createCompany_Success() {
        CompanyDTO dto = new CompanyDTO();
        dto.setName("FPT Software");
        dto.setAddress("Hà Nội");

        when(userRepository.findByEmail("main@fpt.vn")).thenReturn(Optional.of(mainHr));
        when(companyRepository.save(any(Company.class))).thenReturn(company);
        when(companyRecruiterRepository.save(any(CompanyRecruiter.class))).thenReturn(mainMembership);
        when(userRepository.findByRole_NameAndIsActiveTrue(RoleName.ROLE_ADMIN)).thenReturn(List.of());

        CompanyMembershipResponse response = recruiterCompanyService.createCompany("main@fpt.vn", dto);

        assertThat(response.getName()).isEqualTo("FPT Software");
        assertThat(response.getCompanyStatus()).isEqualTo("PENDING");
        assertThat(response.getRole()).isEqualTo(CompanyRecruiterRole.MAIN_HR);
        verify(notificationService).createNotification(eq(mainHr), eq("Đăng ký công ty thành công"), anyString(), eq(NotificationType.COMPANY_STATUS), eq(10L), eq("/recruiter/company"));
    }

    @Test
    @DisplayName("Cập nhật công ty chuyển trạng thái về PENDING để Admin duyệt lại")
    void updateCompany_ResetsStatusToPending() {
        company.setStatus("APPROVED");
        CompanyDTO dto = new CompanyDTO();
        dto.setName("FPT Software Updated");

        when(userRepository.findByEmail("main@fpt.vn")).thenReturn(Optional.of(mainHr));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(mainMembership));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRepository.save(any(Company.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByRole_NameAndIsActiveTrue(RoleName.ROLE_ADMIN)).thenReturn(List.of());

        CompanyMembershipResponse response = recruiterCompanyService.updateCompany("main@fpt.vn", 10L, dto);

        assertThat(response.getCompanyStatus()).isEqualTo("PENDING");
        verify(notificationService).createNotification(eq(mainHr), eq("Cập nhật công ty thành công"), anyString(), eq(NotificationType.COMPANY_STATUS), eq(10L), eq("/recruiter/company"));
    }

    @Test
    @DisplayName("Gửi yêu cầu tham gia công ty và chặn gửi trùng khi đã thuộc công ty")
    void requestToJoinCompany_SuccessAndDuplicateBlocked() {
        CompanyRecruiter pendingJoin = CompanyRecruiter.builder()
                .id(101L)
                .recruiter(hrMember)
                .company(company)
                .role(CompanyRecruiterRole.HR)
                .status(CompanyRecruiterStatus.PENDING)
                .build();

        when(userRepository.findByEmail("hr2@fpt.vn")).thenReturn(Optional.of(hrMember));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 10L))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(pendingJoin));
        when(companyRecruiterRepository.save(any(CompanyRecruiter.class))).thenReturn(pendingJoin);
        when(companyRecruiterRepository.findByCompany_IdAndRoleAndStatus(10L, CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED))
                .thenReturn(Optional.of(mainMembership));

        CompanyJoinRequestResponse joinRes = recruiterCompanyService.requestToJoinCompany("hr2@fpt.vn", 10L);
        assertThat(joinRes.getStatus()).isEqualTo(CompanyRecruiterStatus.PENDING);

        assertThatThrownBy(() -> recruiterCompanyService.requestToJoinCompany("hr2@fpt.vn", 10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("đã thuộc công ty");
    }

    @Test
    @DisplayName("MAIN_HR xóa thành viên HR thường thành công")
    void removeMember_Success() {
        CompanyRecruiter member = CompanyRecruiter.builder()
                .id(101L)
                .recruiter(hrMember)
                .company(company)
                .role(CompanyRecruiterRole.HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        when(userRepository.findByEmail("main@fpt.vn")).thenReturn(Optional.of(mainHr));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(mainMembership));
        when(companyRecruiterRepository.findById(101L)).thenReturn(Optional.of(member));

        recruiterCompanyService.removeMember("main@fpt.vn", 10L, 101L);

        verify(companyRecruiterRepository).delete(member);
    }

    @Test
    @DisplayName("MAIN_HR đã duyệt được phép xóa công ty")
    void deleteCompany_MainHrApproved_DeletesCompany() {
        ReflectionTestUtils.setField(recruiterCompanyService, "jobRepository", jobRepository);
        when(userRepository.findByEmail("main@fpt.vn")).thenReturn(Optional.of(mainHr));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(mainMembership));
        when(jobRepository.findByCompanyId(10L, Pageable.unpaged())).thenReturn(org.springframework.data.domain.Page.empty());

        recruiterCompanyService.deleteCompany("main@fpt.vn", 10L);

        verify(companyRecruiterRepository).deleteByCompanyId(10L);
        verify(companyRepository).delete(company);
    }

    @Test
    @DisplayName("HR thường không được phép xóa công ty (ném UnauthorizedException)")
    void deleteCompany_RegularHr_ThrowsUnauthorized() {
        CompanyRecruiter hrMembership = CompanyRecruiter.builder()
                .id(101L)
                .recruiter(hrMember)
                .company(company)
                .role(CompanyRecruiterRole.HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        when(userRepository.findByEmail("hr2@fpt.vn")).thenReturn(Optional.of(hrMember));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 10L)).thenReturn(Optional.of(hrMembership));

        assertThatThrownBy(() -> recruiterCompanyService.deleteCompany("hr2@fpt.vn", 10L))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("MAIN_HR");
        verify(companyRepository, never()).delete(any());
        verify(companyRecruiterRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Người dùng ngoài công ty bị chặn khi gọi xóa hoặc rời công ty")
    void deleteAndLeaveCompany_Outsider_ThrowsUnauthorized() {
        when(userRepository.findByEmail("hr2@fpt.vn")).thenReturn(Optional.of(hrMember));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> recruiterCompanyService.deleteCompany("hr2@fpt.vn", 10L))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> recruiterCompanyService.leaveCompany("hr2@fpt.vn", 10L))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @DisplayName("HR thường rời khỏi công ty chỉ xóa tư cách thành viên cá nhân")
    void leaveCompany_RegularHr_DeletesMembershipOnly() {
        CompanyRecruiter hrMembership = CompanyRecruiter.builder()
                .id(101L)
                .recruiter(hrMember)
                .company(company)
                .role(CompanyRecruiterRole.HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        when(userRepository.findByEmail("hr2@fpt.vn")).thenReturn(Optional.of(hrMember));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 10L)).thenReturn(Optional.of(hrMembership));

        recruiterCompanyService.leaveCompany("hr2@fpt.vn", 10L);

        verify(companyRecruiterRepository).delete(hrMembership);
        verify(companyRepository, never()).delete(any());
    }

    @Test
    @DisplayName("MAIN_HR không thể tự rời công ty qua endpoint leave")
    void leaveCompany_MainHr_ThrowsBadRequest() {
        when(userRepository.findByEmail("main@fpt.vn")).thenReturn(Optional.of(mainHr));
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(mainMembership));

        assertThatThrownBy(() -> recruiterCompanyService.leaveCompany("main@fpt.vn", 10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("MAIN_HR");
        verify(companyRecruiterRepository, never()).delete(any());
    }
}
