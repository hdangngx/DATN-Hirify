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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PublicCompanyServiceImplTest {

    @Mock private CompanyRepository companyRepository;
    @Mock private JobRepository jobRepository;

    @InjectMocks
    private PublicCompanyServiceImpl publicCompanyService;

    @Test
    @DisplayName("Chỉ trả về các công ty có trạng thái APPROVED và đếm số việc làm đang mở")
    void getCompanies_FiltersApprovedOnly() {
        Company approved = Company.builder().id(1L).name("VNG").status("APPROVED").build();
        Company pending = Company.builder().id(2L).name("Pending Corp").status("PENDING").build();

        when(companyRepository.findByNameContainingIgnoreCaseOrderByNameAsc("v"))
                .thenReturn(List.of(approved, pending));
        when(jobRepository.countByCompanyIdAndStatus(1L, JobStatus.PUBLISHED)).thenReturn(4L);

        List<CompanyPublicResponse> result = publicCompanyService.getCompanies(" v ");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getName()).isEqualTo("VNG");
        assertThat(result.get(0).getOpenJobs()).isEqualTo(4L);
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
