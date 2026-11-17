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

    @Test
    @DisplayName("CvParsedDataResponse tự động chuẩn hóa số năm kinh nghiệm từ chuỗi LLM linh hoạt (Mục 5.1)")
    void cvParsedDataResponse_NormalizesExperienceYearsFlexibly() {
        CvParsedDataResponse res = new CvParsedDataResponse();

        res.setExperienceYearsFlexible("2 năm");
        assertThat(res.getExperienceYears()).isEqualTo(2);

        res.setExperienceYearsFlexible("3.5 năm kinh nghiệm");
        assertThat(res.getExperienceYears()).isEqualTo(4); // làm tròn 3.5 -> 4

        res.setExperienceYearsFlexible("5+ năm");
        assertThat(res.getExperienceYears()).isEqualTo(5);

        res.setExperienceYearsFlexible("fresher mới tốt nghiệp");
        assertThat(res.getExperienceYears()).isZero();

        res.setExperienceYearsFlexible(3);
        assertThat(res.getExperienceYears()).isEqualTo(3);
    }

    @Test
    @DisplayName("Fresher hoặc CV không đề cập năm kinh nghiệm phải trả về 0 năm")
    void testExperienceYears_FresherReturnsZero() {
        CvParsedDataResponse res = new CvParsedDataResponse();
        res.setExperienceYearsFlexible("Fresher Java");
        assertThat(res.getExperienceYears()).isZero();

        res.setExperienceYearsFlexible("Thực tập sinh năm cuối");
        assertThat(res.getExperienceYears()).isZero();

        res.setExperienceYearsFlexible(null);
        assertThat(res.getExperienceYears()).isZero();
    }

    @Test
    @DisplayName("Chuỗi desiredPosition để trống khi không có mục tiêu nghề nghiệp")
    void testDesiredPosition_EmptyWhenNotSpecified() {
        CvParsedDataResponse res = CvParsedDataResponse.builder()
                .fullName("Nguyễn Văn A")
                .headline("Sinh viên CNTT")
                .desiredPosition("")
                .experienceYears(0)
                .build();

        assertThat(res.getDesiredPosition()).isEmpty();
        assertThat(res.getExperienceYears()).isZero();
    }

    @Test
    @DisplayName("Cross-Validation: workExperience rỗng thì dù LLM trả về số năm > 0 cũng phải ép về 0")
    void testCrossValidation_EmptyWorkExperienceForcesZero() {
        CvParsedDataResponse parsed = CvParsedDataResponse.builder()
                .fullName("Nguyễn Văn B")
                .experienceYears(3) // Giả định LLM ảo giác ra 3 năm
                .workExperience("")  // Không hề có kinh nghiệm thực tế
                .build();

        // Chạy qua hàm validate nội bộ
        org.springframework.test.util.ReflectionTestUtils.invokeMethod(
                cvParsingService, "validateAndNormalizeResponse", parsed);

        assertThat(parsed.getExperienceYears()).isZero();
    }

    @Test
    @DisplayName("Cross-Validation: Chặn ảo giác kinh nghiệm vượt mốc thời gian thực tế trong CV")
    void testCrossValidation_CapsExperienceByStartYear() {
        int currentYear = java.time.Year.now().getValue();
        // CV chỉ mới đi làm từ năm trước
        String workText = "Công ty ABC: " + (currentYear - 1) + " đến nay - Lập trình viên Backend.";

        CvParsedDataResponse parsed = CvParsedDataResponse.builder()
                .fullName("Trần Văn C")
                .experienceYears(5) // LLM ảo giác ra 5 năm
                .workExperience(workText)
                .build();

        org.springframework.test.util.ReflectionTestUtils.invokeMethod(
                cvParsingService, "validateAndNormalizeResponse", parsed);

        // Tối đa chỉ có thể là 1-2 năm (currentYear - earliestYear)
        assertThat(parsed.getExperienceYears()).isLessThanOrEqualTo(2);
    }

    @Test
    @DisplayName("Cross-Validation: Xóa desiredPosition nếu bị sao chép y hệt headline")
    void testDesiredPosition_ClearedIfIdenticalToHeadline() {
        CvParsedDataResponse parsed = CvParsedDataResponse.builder()
                .fullName("Lê Văn D")
                .headline("Java Developer")
                .desiredPosition("Java Developer")
                .workExperience("Làm việc tại công ty X từ 2020 đến 2023.")
                .build();

        org.springframework.test.util.ReflectionTestUtils.invokeMethod(
                cvParsingService, "validateAndNormalizeResponse", parsed);

        assertThat(parsed.getDesiredPosition()).isEmpty();
    }
    
}