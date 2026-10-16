package com.example.jobportal.dto.response;

import com.example.jobportal.entity.JobCategory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HomeStatsResponse {

    private long openJobs;
    private long companies;
    private long candidates;

    private Map<JobCategory, Long> categoryCounts;
}