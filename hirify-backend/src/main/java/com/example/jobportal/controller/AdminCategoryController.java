package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/categories")
@RequiredArgsConstructor
public class AdminCategoryController {

    private final JobRepository jobRepository;

    /**
     * Job categories are defined by the JobCategory enum, not a CRUD table.
     * Expose the actual supported values and their published-job counts instead
     * of displaying skills as categories or advertising unsupported mutations.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<CategorySummary>>> getCategories() {
        List<CategorySummary> categories = Arrays.stream(JobCategory.values())
                .map(category -> new CategorySummary(
                        category.name(),
                        labelFor(category),
                        jobRepository.countPublishedAndApprovedByCategory(JobStatus.PUBLISHED, category)))
                .sorted((a, b) -> Long.compare(b.publishedJobs(), a.publishedJobs()))
                .toList();
        return ResponseEntity.ok(ApiResponse.success(categories));
    }

    private String labelFor(JobCategory category) {
        return switch (category) {
            case INFORMATION_TECHNOLOGY -> "Công nghệ thông tin";
            case BUSINESS -> "Kinh doanh";
            case MARKETING -> "Marketing";
            case FINANCE -> "Tài chính";
            case DESIGN -> "Thiết kế";
            case HUMAN_RESOURCES -> "Nhân sự";
            case OTHER -> "Khác";
        };
    }

    public record CategorySummary(String code, String label, long publishedJobs) {}
}
