package com.example.jobportal.dto.request;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class JobFilterParams {
    private String keyword;
    private String location;
    private BigDecimal minSalary;
    private BigDecimal maxSalary;
    private Integer page = 0;
    private Integer size = 10;
    private String sortBy = "createdAt";
    private String sortDir = "desc";
}