package com.example.jobportal.repository;

import com.example.jobportal.entity.CandidateInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface CandidateProfileRepository extends JpaRepository<CandidateInfo, Long> {
    Optional<CandidateInfo> findByUserId(Long userId);

    @Query("SELECT c FROM CandidateInfo c LEFT JOIN FETCH c.skills WHERE c.id = :id")
    Optional<CandidateInfo> findByIdWithSkills(@Param("id") Long id);
}