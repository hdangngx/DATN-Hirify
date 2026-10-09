package com.example.jobportal.repository;

import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {

    Page<Job> findByCompanyId(Long companyId, Pageable pageable);

    // Custom JPQL Query: Tìm kiếm công việc đa tiêu chí (Từ khóa, Địa điểm, Khoảng lương)
    @Query("SELECT DISTINCT j FROM Job j " +
           "LEFT JOIN j.skills s " +
           "WHERE j.status = :status " +
           "AND (:keyword IS NULL OR LOWER(j.title) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "     OR LOWER(j.description) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "     OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:location IS NULL OR LOWER(j.location) LIKE LOWER(CONCAT('%', :location, '%'))) " +
           "AND (:minSalary IS NULL OR j.maxSalary >= :minSalary) " +
           "AND (:maxSalary IS NULL OR j.minSalary <= :maxSalary)")
    Page<Job> filterJobs(@Param("keyword") String keyword,
                         @Param("location") String location,
                         @Param("minSalary") BigDecimal minSalary,
                         @Param("maxSalary") BigDecimal maxSalary,
                         @Param("status") JobStatus status,
                         Pageable pageable);

    // Thống kê số lượng bài đăng tuyển theo Trạng thái
    long countByStatus(JobStatus status);
}