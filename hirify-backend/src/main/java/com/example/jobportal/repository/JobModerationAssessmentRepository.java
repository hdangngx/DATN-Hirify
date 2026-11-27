package com.example.jobportal.repository;

import com.example.jobportal.entity.JobModerationAssessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface JobModerationAssessmentRepository extends JpaRepository<JobModerationAssessment, Long> {
    Optional<JobModerationAssessment> findFirstByJob_IdAndContentHashOrderByIdDesc(Long jobId, String contentHash);
}
