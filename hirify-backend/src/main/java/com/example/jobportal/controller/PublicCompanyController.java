package com.example.jobportal.controller;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/companies")
@RequiredArgsConstructor
public class PublicCompanyController {

    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CompanyDTO>>> getCompanies() {
        List<CompanyDTO> companies = companyRepository.findAll()
                .stream()
                .map(this::toCompanyDto)
                .toList();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách công ty thành công", companies));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CompanyDTO>> getCompany(@PathVariable Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Công ty", "id", id));
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin công ty thành công", toCompanyDto(company)));
    }

    private CompanyDTO toCompanyDto(Company company) {
        if (company == null) return null;
        return CompanyDTO.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .build();
    }
}