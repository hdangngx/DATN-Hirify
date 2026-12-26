package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonProperty;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobRecommendationResponse {
    private JobResponse job;
    private Integer matchScore; // Điểm tổng thể (0 - 100%)
    @JsonProperty("reasons")
    private List<String> matchReasons; // Danh sách các lý do phù hợp
    private Double skillMatchScore; // Điểm khớp kỹ năng (50%)
    private Double locationMatchScore; // Điểm khớp địa điểm (20%)
    private Double titleCategoryMatchScore; // Điểm khớp vị trí / ngành nghề (15%)
    private Double salaryMatchScore; // Điểm khớp mức lương (10%), null khi chưa đủ dữ liệu
    private Boolean salaryEvaluated; // true khi đủ dữ liệu lương ứng viên và tin tuyển dụng
    private String salaryReason; // Lý do đánh giá chi tiết tiêu chí mức lương
    private Double experienceMatchScore; // Điểm khớp kinh nghiệm (5%)
}