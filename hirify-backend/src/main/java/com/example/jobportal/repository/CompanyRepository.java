package com.example.jobportal.repository;

import com.example.jobportal.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CompanyRepository extends JpaRepository<Company, Long> {

    // Tìm kiếm top 10 công ty theo tên (không phân biệt hoa/thường) và sắp xếp A-Z
    @Query("SELECT c FROM Company c WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%')) ORDER BY c.name ASC")
    List<Company> findTop10ByNameContainingIgnoreCaseOrderByNameAsc(@Param("name") String name);

    // Tìm kiếm tất cả công ty theo tên (không phân biệt hoa/thường) và sắp xếp A-Z
    @Query("SELECT c FROM Company c WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%')) ORDER BY c.name ASC")
    List<Company> findByNameContainingIgnoreCaseOrderByNameAsc(@Param("name") String name);
}