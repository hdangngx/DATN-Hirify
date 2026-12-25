package com.example.jobportal.repository;

import com.example.jobportal.entity.CvSecurityCheck;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CvSecurityCheckRepository extends JpaRepository<CvSecurityCheck, Long> {
    List<CvSecurityCheck> findByResumeId(Long resumeId);
}