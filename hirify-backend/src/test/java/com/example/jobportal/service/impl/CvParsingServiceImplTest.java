package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CvParsedDataResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("null")
class CvParsingServiceImplTest {

    private CvParsingServiceImpl cvParsingService;

    @BeforeEach
    void setUp() {
        cvParsingService = new CvParsingServiceImpl();
        ReflectionTestUtils.setField(cvParsingService, "apiKey", "");
    }

    @Test
    @DisplayName("Trả về DTO rỗng khi văn bản CV truyền vào bị null hoặc trống")
    void parseCvText_NullOrBlank_ReturnsEmptyResponse() {
        CvParsedDataResponse resNull = cvParsingService.parseCvText(null);
        CvParsedDataResponse resBlank = cvParsingService.parseCvText("   ");

        assertThat(resNull).isNotNull();
        assertThat(resBlank).isNotNull();
        assertThat(resNull.getFullName()).isNull();
    }

    @Test
    @DisplayName("Trả về DTO rỗng khi chưa cấu hình GEMINI_API_KEY")
    void parseCvText_NoApiKey_ReturnsEmptyResponse() {
        CvParsedDataResponse response = cvParsingService.parseCvText("Nguyễn Văn A - Lập trình viên Java");

        assertThat(response).isNotNull();
        assertThat(response.getFullName()).isNull();
    }
}