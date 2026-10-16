package com.example.jobportal.dto.request;

import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobType;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Set;

@Data
public class JobFilterParams {

    private String keyword;
    private String location;

    private JobCategory category;
    private Set<JobType> jobTypes;

    private BigDecimal minSalary;
    private BigDecimal maxSalary;

    private Integer page = 0;
    private Integer size = 10;

    private String sortBy = "createdAt";
    private String sortDir = "desc";
}