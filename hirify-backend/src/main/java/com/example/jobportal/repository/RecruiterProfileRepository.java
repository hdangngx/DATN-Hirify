package com.example.jobportal.repository;

import com.example.jobportal.entity.RecruiterInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RecruiterProfileRepository extends JpaRepository<RecruiterInfo, Long> {
    Optional<RecruiterInfo> findByUserId(Long userId);
}