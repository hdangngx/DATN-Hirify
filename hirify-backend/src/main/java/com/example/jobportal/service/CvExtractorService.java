package com.example.jobportal.service;

import org.springframework.web.multipart.MultipartFile;

public interface CvExtractorService {
    /**
     * Trích xuất nội dung văn bản thô từ file CV (PDF / DOCX)
     * @param file Tệp CV được tải lên từ client
     * @return Chuỗi văn bản đã trích xuất
     */
    String extractText(MultipartFile file);
}