package com.example.jobportal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.text.Normalizer;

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

    @Test
    @DisplayName("Tự động chuẩn hóa Unicode NFC và loại bỏ ký tự Zero-width ẩn trong CV (Mục 2.3)")
    void extractText_NormalizesUnicodeAndRemovesHiddenChars() {
        // Tạo chuỗi tiếng Việt dạng tổ hợp NFD ("Tiếng Việt") kèm Zero-width space (\u200B) và non-breaking space (\u00A0)
        String nfdText = Normalizer.normalize("Nguyễn\u200B Văn\u00A0 A - Lập trình viên", Normalizer.Form.NFD);
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "cv.txt",
                "text/plain",
                nfdText.getBytes()
        );

        String result = cvExtractorService.extractText(file);

        assertThat(result).isNotNull();
        // Kiểm tra kết quả bắt buộc đã được đưa về chuẩn dựng sẵn NFC
        assertThat(Normalizer.isNormalized(result, Normalizer.Form.NFC)).isTrue();
        // Kiểm tra ký tự ẩn \u200B đã bị loại bỏ hoàn toàn
        assertThat(result).doesNotContain("\u200B");
        assertThat(result).contains("Nguyễn Văn A - Lập trình viên");
    }
}