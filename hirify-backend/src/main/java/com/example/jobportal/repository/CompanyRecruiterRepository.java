package com.example.jobportal.repository;

import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface CompanyRecruiterRepository extends JpaRepository<CompanyRecruiter, Long> {
    List<CompanyRecruiter> findByRecruiter_IdAndStatus(Long recruiterId, CompanyRecruiterStatus status);
    List<CompanyRecruiter> findByCompany_IdAndStatus(Long companyId, CompanyRecruiterStatus status);
    Optional<CompanyRecruiter> findByRecruiter_IdAndCompany_Id(Long recruiterId, Long companyId);
    Optional<CompanyRecruiter> findByCompany_IdAndRoleAndStatus(Long companyId, CompanyRecruiterRole role, CompanyRecruiterStatus status);
    long countByCompany_IdAndRoleAndStatus(Long companyId, CompanyRecruiterRole role, CompanyRecruiterStatus status);
    boolean existsByRecruiter_IdAndCompany_Id(Long recruiterId, Long companyId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM CompanyRecruiter cr WHERE cr.company.id = :companyId")
    void deleteByCompanyId(@Param("companyId") Long companyId);

    @Query("SELECT cr FROM CompanyRecruiter cr JOIN FETCH cr.recruiter WHERE cr.company.id IN :companyIds AND cr.status = :status")
    List<CompanyRecruiter> findWithRecruiterByCompanyIdsAndStatus(
            @Param("companyIds") Collection<Long> companyIds,
            @Param("status") CompanyRecruiterStatus status
    );

    @Query("SELECT cr FROM CompanyRecruiter cr JOIN FETCH cr.recruiter WHERE cr.company.id IN :companyIds")
    List<CompanyRecruiter> findWithRecruiterByCompanyIds(
            @Param("companyIds") Collection<Long> companyIds
    );
}