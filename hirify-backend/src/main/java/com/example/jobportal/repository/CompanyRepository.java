package com.example.jobportal.repository;

import com.example.jobportal.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CompanyRepository extends JpaRepository<Company, Long> {

    @Query("""
            SELECT c
            FROM Company c
            WHERE (
                :keyword = ''
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.address) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
            )
            AND (:status = '' OR UPPER(c.status) = UPPER(:status))
            """)
    Page<Company> searchForAdmin(
            @Param("keyword") String keyword,
            @Param("status") String status,
            Pageable pageable
    );

    // Tìm kiếm top 10 công ty đã được phê duyệt theo tên và sắp xếp A-Z
    @Query("SELECT c FROM Company c WHERE c.status = 'APPROVED' AND LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%')) ORDER BY c.name ASC")
    List<Company> findTop10ByNameContainingIgnoreCaseOrderByNameAsc(@Param("name") String name);

    // Tìm kiếm tất cả công ty đã được phê duyệt theo tên và sắp xếp A-Z
    @Query("SELECT c FROM Company c WHERE c.status = 'APPROVED' AND LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%')) ORDER BY c.name ASC")
    List<Company> findByNameContainingIgnoreCaseOrderByNameAsc(@Param("name") String name);

    @Query("""
            SELECT c FROM Company c
            WHERE UPPER(c.status) = 'APPROVED'
              AND (:name = '' OR LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%')))
            """)
    Page<Company> findApprovedByNameContainingIgnoreCase(@Param("name") String name, Pageable pageable);

    @Query("SELECT COUNT(c) FROM Company c WHERE UPPER(c.status) = UPPER(:status)")
    long countByStatusIgnoreCase(@Param("status") String status);
}