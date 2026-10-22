package com.example.jobportal.repository;

import com.example.jobportal.entity.CvSecurityCheck;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CvSecurityCheckRepository extends JpaRepository<CvSecurityCheck, Long> {
    List<CvSecurityCheck> findByResumeId(Long resumeId);
    Optional<CvSecurityCheck> findFirstByResumeIdOrderByCreatedAtDesc(Long resumeId);
}