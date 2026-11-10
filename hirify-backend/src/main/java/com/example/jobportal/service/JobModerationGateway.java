package com.example.jobportal.service;

import java.util.Map;

public interface JobModerationGateway {

    /**
     * DTO kết quả kiểm duyệt từ mô hình Transformer nội bộ
     */
    record ModerationDecision(
            boolean available,
            String label,             // "SAFE", "SUSPICIOUS", "SCAM"
            Double confidence,        // Xác suất dự đoán (0.0 - 1.0)
            Map<String, Double> scores, // Phân phối điểm số theo từng nhãn
            String modelVersion,      // Phiên bản checkpoint (ví dụ: "job-moderation-phobert")
            String message            // Thông điệp trạng thái kết nối
    ) {
        public static ModerationDecision unavailable(String message) {
            return new ModerationDecision(false, null, null, null, null, message);
        }

        public static ModerationDecision success(String label, Double confidence, Map<String, Double> scores, String modelVersion) {
            return new ModerationDecision(true, label, confidence, scores, modelVersion, "ML Phân loại thành công");
        }
    }

    /**
     * Gửi nội dung tin tuyển dụng sang Service FastAPI để kiểm duyệt
     *
     * @param jobText Chuỗi nội dung tổng hợp gồm: Tiêu đề + Mô tả + Yêu cầu + Quyền lợi
     * @return ModerationDecision chứa nhãn và điểm số (hoặc unavailable nếu service chưa sẵn sàng)
     */
    ModerationDecision checkJob(String jobText);
}