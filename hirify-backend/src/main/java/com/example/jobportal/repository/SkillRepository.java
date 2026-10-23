package com.example.jobportal.repository;

import com.example.jobportal.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SkillRepository extends JpaRepository<Skill, Long> {

    Optional<Skill> findByName(String name);
    
    // Bổ sung hỗ trợ tìm kiếm kỹ năng không phân biệt chữ hoa/thường cho AI Auto-fill
    Optional<Skill> findByNameIgnoreCase(String name);

    boolean existsByName(String name);

    @Modifying
    @Query(value = "DELETE FROM candidate_skills WHERE skill_id = :skillId", nativeQuery = true)
    void deleteCandidateSkillsBySkillId(@Param("skillId") Long skillId);

    @Modifying
    @Query(value = "DELETE FROM job_skills WHERE skill_id = :skillId", nativeQuery = true)
    void deleteJobSkillsBySkillId(@Param("skillId") Long skillId);
}