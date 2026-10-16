package com.example.jobportal.repository;

import com.example.jobportal.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CompanyRepository extends JpaRepository<Company, Long> {

    List<Company> findTop10ByNameContainingIgnoreCaseOrderByNameAsc(
            String name
    );

    List<Company> findByNameContainingIgnoreCaseOrderByNameAsc(
            String name
    );
}