package com.example.jobportal.service;

import java.io.InputStream;
import org.springframework.web.multipart.MultipartFile;

public interface CvExtractorService {
    /**
     * Trích xuất nội dung văn bản thô từ file CV (PDF / DOCX)
     * @param file Tệp CV được tải lên từ client
     * @return Chuỗi văn bản đã trích xuất
     */
    String extractText(MultipartFile file);

    /**
     * Trích xuất nội dung văn bản thô từ InputStream của file CV
     * @param inputStream Luồng nhị phân của tệp
     * @param originalFilename Tên tệp gốc để xác định định dạng
     * @return Chuỗi văn bản đã trích xuất
     */
    String extractText(InputStream inputStream, String originalFilename);
}