package com.example.jobportal.repository;

import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRole_NameAndIsActiveTrue(RoleName roleName);

    @Query("""
            SELECT COUNT(u)
            FROM User u
            WHERE u.role.name = :roleName
            AND u.isActive = true
            """)
    long countActiveUsersByRole(
            @Param("roleName") RoleName roleName
    );
}