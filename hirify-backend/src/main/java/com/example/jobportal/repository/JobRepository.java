package com.example.jobportal.repository;

import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.JobType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.Optional;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {

    @Query(value = "select * from jobs where id = :id for update", nativeQuery = true)
    Optional<Job> findForUpdate(@Param("id") Long id);

    Optional<Job> findByIdAndStatus(Long id, JobStatus status);

    Page<Job> findByCompanyId(
            Long companyId,
            Pageable pageable
    );

    Page<Job> findByCompanyIdAndStatus(
            Long companyId,
            JobStatus status,
            Pageable pageable
    );

    long countByCompanyIdAndStatus(
            Long companyId,
            JobStatus status
    );

    // Bổ sung phương thức lấy danh sách công việc theo 1 status
    Page<Job> findByStatus(JobStatus status, Pageable pageable);

    // Bổ sung phương thức lấy danh sách công việc theo danh sách các status (dùng cho PENDING_APPROVAL và DRAFT)
    Page<Job> findByStatusIn(List<JobStatus> statuses, Pageable pageable);

    @Query("""
            SELECT DISTINCT j
            FROM Job j
            LEFT JOIN j.skills s
            WHERE j.status IN :statuses
            AND (
                :keyword = ''
                OR LOWER(j.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(j.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(j.company.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            )
            """)
    Page<Job> searchForAdmin(
            @Param("statuses") List<JobStatus> statuses,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query("""
            SELECT DISTINCT j
            FROM Job j
            LEFT JOIN j.skills s
            WHERE j.status = :status
            AND (
                :keyword = ''
                OR LOWER(j.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(j.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(j.company.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            )
            AND (
                :location = ''
                OR LOWER(j.location) LIKE LOWER(CONCAT('%', :location, '%'))
            )
            AND (
                :category IS NULL
                OR j.category = :category
            )
            AND (
                :filterJobTypes = false
                OR j.jobType IN (:jobTypes)
                OR (
                    j.jobType IS NULL
                    AND :includeNullAsFullTime = true
                )
            )
            AND (
                :filterMinSalary = false
                OR (j.maxSalary IS NOT NULL AND j.maxSalary >= :minSalary)
            )
            AND (
                :filterMaxSalary = false
                OR (
                    :filterMinSalary = true
                    AND j.minSalary IS NOT NULL
                    AND j.minSalary <= :maxSalary
                )
                OR (
                    :filterMinSalary = false
                    AND (
                        (j.maxSalary IS NOT NULL AND j.maxSalary <= :maxSalary)
                        OR (j.maxSalary IS NULL AND j.minSalary IS NOT NULL AND j.minSalary <= :maxSalary)
                    )
                )
            )
            """)
    Page<Job> filterJobs(
            @Param("keyword") String keyword,
            @Param("location") String location,
            @Param("category") JobCategory category,
            @Param("jobTypes") Set<JobType> jobTypes,
            @Param("filterJobTypes") boolean filterJobTypes,
            @Param("includeNullAsFullTime") boolean includeNullAsFullTime,
            @Param("minSalary") BigDecimal minSalary,
            @Param("maxSalary") BigDecimal maxSalary,
            @Param("filterMinSalary") boolean filterMinSalary,
            @Param("filterMaxSalary") boolean filterMaxSalary,
            @Param("status") JobStatus status,
            Pageable pageable
    );

    long countByStatus(
            JobStatus status
    );

    long countByStatusAndCategory(
            JobStatus status,
            JobCategory category
    );

    @Query("SELECT COUNT(j) FROM Job j WHERE j.status = :status AND j.category = :category AND (j.company IS NOT NULL AND j.company.status = 'APPROVED')")
    long countPublishedAndApprovedByCategory(
            @Param("status") JobStatus status,
            @Param("category") JobCategory category
    );

    @Query("""
            SELECT j
            FROM Job j
            LEFT JOIN FETCH j.company c
            WHERE j.status IN :statuses
            AND (
                :keyword = ''
                OR LOWER(j.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(j.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(j.location, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR EXISTS (
                    SELECT 1 FROM j.skills s
                    WHERE LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
            )
            """)
    List<Job> findForAdminModeration(
            @Param("statuses") List<JobStatus> statuses,
            @Param("keyword") String keyword
    );

    @Query("SELECT j FROM Job j LEFT JOIN FETCH j.company WHERE j.status = :status")
    List<Job> findWithCompanyByStatus(@Param("status") JobStatus status);

    @Query("SELECT j FROM Job j LEFT JOIN FETCH j.company WHERE j.id = :id")
    Optional<Job> findWithCompanyById(@Param("id") Long id);

    @Query("SELECT j.id, s FROM Job j JOIN j.skills s WHERE j.id IN :jobIds")
    List<Object[]> findSkillPairsByJobIds(@Param("jobIds") Collection<Long> jobIds);

    @Query("SELECT j.status, COUNT(j) FROM Job j GROUP BY j.status")
    List<Object[]> countGroupedByStatus();
}