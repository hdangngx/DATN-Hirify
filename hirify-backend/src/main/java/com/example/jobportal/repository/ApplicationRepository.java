package com.example.jobportal.repository;

import com.example.jobportal.entity.Application;
import com.example.jobportal.entity.ApplicationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long> {

    Page<Application> findByCandidateInfoId(Long candidateInfoId, Pageable pageable);

    Page<Application> findByJobId(Long jobId, Pageable pageable);

    Boolean existsByJobIdAndCandidateInfoId(Long jobId, Long candidateInfoId);

    Optional<Application> findByJobIdAndCandidateInfoId(Long jobId, Long candidateInfoId);

    // Native Query: Thống kê số lượt ứng tuyển trong N ngày gần nhất (Dành cho Dashboard Admin)
    @Query(value = "SELECT COUNT(*) FROM applications a WHERE a.created_at >= NOW() - INTERVAL :days DAY", nativeQuery = true)
    long countRecentApplications(@Param("days") int days);

    // Đếm lượt ứng tuyển theo Trạng thái
    long countByStatus(ApplicationStatus status);
}