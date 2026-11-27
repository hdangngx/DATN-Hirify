package com.example.jobportal.repository;

import com.example.jobportal.entity.Application;
import com.example.jobportal.entity.ApplicationStatus;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long> {
    Page<Application> findByCandidateInfoId(Long candidateInfoId, Pageable pageable);
    Page<Application> findByJobId(Long jobId, Pageable pageable);
    List<Application> findByJobId(Long jobId);
    Page<Application> findByJob_Company_Id(Long companyId, Pageable pageable);
    List<Application> findByJob_Company_Id(Long companyId);
    Boolean existsByJobIdAndCandidateInfoId(Long jobId, Long candidateInfoId);
    Optional<Application> findByJobIdAndCandidateInfoId(Long jobId, Long candidateInfoId);

    @Modifying
    @Query("DELETE FROM Application a WHERE a.job.id = :jobId")
    void deleteByJobId(@Param("jobId") Long jobId);

    @Query(value = "SELECT COUNT(*) FROM applications a WHERE a.created_at >= NOW() - (:days * INTERVAL '1 day')", nativeQuery = true)
    long countRecentApplications(@Param("days") int days);

    long countByStatus(ApplicationStatus status);

    @Query("""
        SELECT CASE WHEN COUNT(a) > 0 THEN TRUE ELSE FALSE END
        FROM Application a, CompanyRecruiter cr
        WHERE (a.resumeUrl = :fileUrl OR a.resumeUrl LIKE CONCAT('%', :fileUrl) OR :fileUrl LIKE CONCAT('%', a.resumeUrl))
        AND a.candidateInfo.id = :candidateId
        AND cr.company.id = a.job.company.id
        AND cr.recruiter.id = :recruiterId
        AND cr.status = :status
    """)
    boolean canRecruiterViewResume(
        @Param("fileUrl") String fileUrl,
        @Param("candidateId") Long candidateId,
        @Param("recruiterId") Long recruiterId,
        @Param("status") CompanyRecruiterStatus status
    );
}