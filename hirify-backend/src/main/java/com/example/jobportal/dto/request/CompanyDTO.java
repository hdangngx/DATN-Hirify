package com.example.jobportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompanyDTO {
    private Long id;

    @NotBlank(message = "Tên công ty không được để trống")
    private String name;

    private String logoUrl;
    private String website;
    private String address;
    private String description;
    private String companySize;
}