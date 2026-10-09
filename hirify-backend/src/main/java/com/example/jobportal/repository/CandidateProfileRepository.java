package com.example.jobportal.repository;

import com.example.jobportal.entity.CandidateInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface CandidateProfileRepository extends JpaRepository<CandidateInfo, Long> {
    Optional<CandidateInfo> findByUserId(Long userId);
}