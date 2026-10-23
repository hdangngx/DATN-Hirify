package com.example.jobportal.service;

import com.example.jobportal.dto.response.CvParsedDataResponse;

public interface CvParsingService {
    /**
     * Phân tích văn bản CV thô thành dữ liệu cấu trúc JSON/DTO bằng Gemini AI
     * @param extractedText Văn bản thô trích xuất từ PDF/DOCX
     * @return DTO chứa các thông tin cá nhân, kỹ năng, kinh nghiệm đã chuẩn hóa
     */
    CvParsedDataResponse parseCvText(String extractedText);
}