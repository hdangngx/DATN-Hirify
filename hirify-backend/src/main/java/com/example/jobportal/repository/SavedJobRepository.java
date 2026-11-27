package com.example.jobportal.repository;

import com.example.jobportal.entity.SavedJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SavedJobRepository extends JpaRepository<SavedJob, Long> {
    List<SavedJob> findByUserIdOrderByIdDesc(Long userId);
    boolean existsByUserIdAndJobId(Long userId, Long jobId);
    void deleteByUserIdAndJobId(Long userId, Long jobId);

    @Modifying
    @Query("DELETE FROM SavedJob s WHERE s.job.id = :jobId")
    void deleteByJobId(@Param("jobId") Long jobId);
}

