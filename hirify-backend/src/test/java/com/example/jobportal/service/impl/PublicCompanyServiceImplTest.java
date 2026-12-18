package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import org.junit.jupiter.api.DisplayName;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class PublicCompanyServiceImplTest {

    @Mock private CompanyRepository companyRepository;
    @Mock private JobRepository jobRepository;

    @InjectMocks
    private PublicCompanyServiceImpl publicCompanyService;

    @Test
    @DisplayName("Phân trang công ty APPROVED theo tên tăng dần và chuẩn hóa page/size/keyword")
    void getCompanies_PaginatesAndClampsParameters() {
        Company approved = Company.builder().id(1L).name("VNG").status("APPROVED").build();
        Pageable expectedPageable = PageRequest.of(0, 12, Sort.by(Sort.Direction.ASC, "name"));

        when(companyRepository.findApprovedByNameContainingIgnoreCase(eq("v"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(approved), expectedPageable, 13));
        when(jobRepository.countByCompanyIdAndStatus(1L, JobStatus.PUBLISHED)).thenReturn(4L);

        Page<CompanyPublicResponse> result = publicCompanyService.getCompanies(" v ", -1, 12);

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getName()).isEqualTo("VNG");
        assertThat(result.getContent().get(0).getOpenJobs()).isEqualTo(4L);
        assertThat(result.getTotalElements()).isEqualTo(13L);
        assertThat(result.getTotalPages()).isEqualTo(2);
        verify(companyRepository).findApprovedByNameContainingIgnoreCase("v", expectedPageable);
    }

    @Test
    @DisplayName("Giới hạn kích thước trang tối đa 100 bản ghi")
    void getCompanies_ClampsMaxSizeTo100() {
        Pageable expectedPageable = PageRequest.of(1, 100, Sort.by(Sort.Direction.ASC, "name"));
        when(companyRepository.findApprovedByNameContainingIgnoreCase(eq(""), eq(expectedPageable)))
                .thenReturn(Page.empty(expectedPageable));

        Page<CompanyPublicResponse> result = publicCompanyService.getCompanies(null, 1, 500);

        assertThat(result.getContent()).isEmpty();
        verify(companyRepository).findApprovedByNameContainingIgnoreCase("", expectedPageable);
    }

    @Test
    @DisplayName("Từ chối xem chi tiết công ty chưa được APPROVED")
    void getCompanyById_NotApproved_ThrowsNotFound() {
        Company pending = Company.builder().id(2L).name("Pending Corp").status("PENDING").build();
        when(companyRepository.findById(2L)).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> publicCompanyService.getCompanyById(2L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
