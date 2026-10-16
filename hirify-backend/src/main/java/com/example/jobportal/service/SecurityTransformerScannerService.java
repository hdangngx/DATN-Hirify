package com.example.jobportal.service;

import com.example.jobportal.entity.SecurityRiskLevel;
import org.springframework.stereotype.Service;

@Service
public class SecurityTransformerScannerService {

    /**
     * Tự động quét CV / Nội dung bài đăng bằng Mô hình Transformer
     */
    public SecurityResult scanContent(String textContent, byte[] fileBytes) {
        // Tích hợp Transformer / Học máy phân loại Mã độc, Spam, Lạm dụng Chatbot, CV Giả
        double riskScore = calculateTransformerRiskScore(textContent, fileBytes);

        if (riskScore > 0.8) {
            return new SecurityResult(SecurityRiskLevel.MALICIOUS, riskScore, "Phát hiện mã độc/phần mềm độc hại hoặc lạm dụng hệ thống!");
        } else if (riskScore > 0.4) {
            return new SecurityResult(SecurityRiskLevel.SUSPICIOUS, riskScore, "Nội dung nghi vấn/chứa từ khóa nhạy cảm. Chờ Admin duyệt.");
        }
        return new SecurityResult(SecurityRiskLevel.SAFE, riskScore, "CV/Bài đăng an toàn.");
    }

    private double calculateTransformerRiskScore(String content, byte[] bytes) {
        // Giả lập logic kiểm tra embedding Transformer
        if (content != null && (content.contains("<script>") || content.contains("EXE_HEADER") || content.contains("SPAM_CHATBOT"))) {
            return 0.95;
        }
        return 0.05;
    }

    public record SecurityResult(SecurityRiskLevel riskLevel, double score, String details) {}
}