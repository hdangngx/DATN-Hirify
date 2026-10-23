package com.example.jobportal.service.impl;

import com.example.jobportal.exception.BadRequestException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ResumeStorageServiceImplTest {

    @TempDir
    Path tempDir;

    private ResumeStorageServiceImpl storageService;

    @BeforeEach
    void setUp() {
        storageService = new ResumeStorageServiceImpl(tempDir.toString());
    }

    @Test
    @DisplayName("Lưu file PDF hợp lệ lên ổ đĩa thành công")
    void store_ValidPdf_Success() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "my_cv.pdf",
                "application/pdf",
                "%PDF-1.4 sample pdf content".getBytes()
        );

        String storedName = storageService.store(file);

        assertThat(storedName).isNotNull();
        assertThat(storedName).endsWith(".pdf");

        Resource resource = storageService.load(storedName);
        assertThat(resource.exists()).isTrue();
    }

    @Test
    @DisplayName("Từ chối lưu file không phải định dạng PDF")
    void store_NonPdfFile_ThrowsBadRequestException() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "my_cv.docx",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "docx content".getBytes()
        );

        assertThatThrownBy(() -> storageService.store(file))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("chỉ hỗ trợ CV định dạng PDF");
    }

    @Test
    @DisplayName("Từ chối lưu file vượt quá dung lượng 5MB")
    void store_FileTooLarge_ThrowsBadRequestException() {
        byte[] largeContent = new byte[6 * 1024 * 1024]; // 6MB
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "large.pdf",
                "application/pdf",
                largeContent
        );

        assertThatThrownBy(() -> storageService.store(file))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("không được vượt quá 5 MB");
    }
}