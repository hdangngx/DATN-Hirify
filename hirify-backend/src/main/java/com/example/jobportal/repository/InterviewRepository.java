package com.example.jobportal.repository;

import com.example.jobportal.entity.Interview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InterviewRepository extends JpaRepository<Interview, Long> {

    List<Interview> findByApplicationIdOrderByInterviewTimeDesc(Long applicationId);

    Optional<Interview> findFirstByApplicationIdOrderByCreatedAtDesc(Long applicationId);

    @Query("""
        SELECT i FROM Interview i
        JOIN i.application a
        JOIN a.job j
        WHERE j.company.id = :companyId
        ORDER BY i.interviewTime DESC
    """)
    List<Interview> findByCompanyId(@Param("companyId") Long companyId);

    @Query("""
        SELECT i FROM Interview i
        JOIN i.application a
        JOIN a.candidateInfo c
        WHERE c.user.id = :userId
        ORDER BY i.interviewTime DESC
    """)
    List<Interview> findByCandidateUserId(@Param("userId") Long userId);
}