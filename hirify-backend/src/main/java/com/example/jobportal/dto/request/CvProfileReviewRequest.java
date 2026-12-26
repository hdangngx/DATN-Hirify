package com.example.jobportal.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Dữ liệu ứng viên đã kiểm tra/chỉnh sửa từ kết quả phân tích CV trước khi xác nhận cập nhật hồ sơ.
 * Cố ý không chứa expectedSalary hay thông tin nhạy cảm khác để không bao giờ ghi đè ngoài ý muốn.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CvProfileReviewRequest {
    private String fullName;
    private String desiredPosition;
    private String headline;
    private Integer experienceYears;
    private String location;
    private String summary;
    private List<String> skills;
}
