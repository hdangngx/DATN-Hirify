package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.HomeStatsResponse;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.PublicHomeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PublicHomeServiceImpl
        implements PublicHomeService {

    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public HomeStatsResponse getHomeStats() {

        Map<JobCategory, Long> categoryCounts =
                new LinkedHashMap<>();

        for (JobCategory category
                : JobCategory.values()) {

            long count =
                    jobRepository
                            .countByStatusAndCategory(
                                    JobStatus.PUBLISHED,
                                    category
                            );

            categoryCounts.put(
                    category,
                    count
            );
        }

        return HomeStatsResponse.builder()
                .openJobs(
                        jobRepository.countByStatus(
                                JobStatus.PUBLISHED
                        )
                )
                .companies(
                        companyRepository.countByStatusIgnoreCase("APPROVED")
                )
                .candidates(
                        userRepository.countActiveUsersByRole(
                                RoleName.ROLE_CANDIDATE
                        )
                )
                .categoryCounts(
                        categoryCounts
                )
                .build();
    }
}