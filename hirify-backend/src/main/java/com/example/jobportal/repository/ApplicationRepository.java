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

    Page<Application> findByJob_Company_Id(Long companyId, Pageable pageable);

    Boolean existsByJobIdAndCandidateInfoId(Long jobId, Long candidateInfoId);

    Optional<Application> findByJobIdAndCandidateInfoId(Long jobId, Long candidateInfoId);

    @Query(
            value = """
                    SELECT COUNT(*)
                    FROM applications a
                    WHERE a.created_at >= NOW() - (:days * INTERVAL '1 day')
                    """,
            nativeQuery = true
    )
    long countRecentApplications(@Param("days") int days);

    long countByStatus(ApplicationStatus status);
}
