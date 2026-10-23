package com.example.jobportal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThat;

class CvExtractorServiceImplTest {

    private CvExtractorServiceImpl cvExtractorService;

    @BeforeEach
    void setUp() {
        cvExtractorService = new CvExtractorServiceImpl();
    }

    @Test
    @DisplayName("Trích xuất văn bản thành công từ Mock File PDF")
    void extractText_ValidPdf_ReturnsNormalizedText() {
        String mockPdfContent = "NGUYEN VAN A\nJava Backend Developer\nKinh nghiem: 2 nam\nKy nang: Java, Spring Boot";
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "cv.pdf",
                "application/pdf",
                mockPdfContent.getBytes()
        );

        String extractedText = cvExtractorService.extractText(file);

        assertThat(extractedText).isNotNull();
        assertThat(extractedText).contains("NGUYEN VAN A");
        assertThat(extractedText).contains("Java");
    }

    @Test
    @DisplayName("Trả về chuỗi rỗng khi file null hoặc rỗng")
    void extractText_EmptyFile_ReturnsEmptyString() {
        MockMultipartFile emptyFile = new MockMultipartFile("file", "empty.pdf", "application/pdf", new byte[0]);

        String extractedTextNull = cvExtractorService.extractText(null);
        String extractedTextEmpty = cvExtractorService.extractText(emptyFile);

        assertThat(extractedTextNull).isEmpty();
        assertThat(extractedTextEmpty).isEmpty();
    }
}