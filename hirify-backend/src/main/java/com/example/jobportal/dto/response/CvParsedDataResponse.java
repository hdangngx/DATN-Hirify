package com.example.jobportal.dto.response;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonSetter;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CvParsedDataResponse {

    private String fullName;
    private String email;
    private String phoneNumber;
    private String location;
    private String desiredPosition;
    private String headline;
    private String summary;
    private Integer experienceYears;

    // Hỗ trợ cả 2 key "extractedSkills" và "skills" từ JSON phản hồi của AI
    @JsonAlias({"skills", "extractedSkills"})
    private List<String> extractedSkills;
    private List<String> skills;

    // Ngành nghề gợi ý từ AI
    private String suggestedCategory;

    private String education;
    private String workExperience;

    // Getter hỗ trợ tương thích ngược cho logic xử lý kỹ năng
    public List<String> getExtractedSkills() {
        if (extractedSkills != null && !extractedSkills.isEmpty()) {
            return extractedSkills;
        }
        return skills;
    }

    /**
     * Bóc tách số năm kinh nghiệm linh hoạt từ JSON LLM (Lỗi 7, 18):
     * Xử lý được cả số nguyên, số thực lẫn chuỗi như "2 năm", "3.5", "5+", "2-3 năm", "fresher"
     */
    @JsonSetter("experienceYears")
    public void setExperienceYearsFlexible(Object rawValue) {
        if (rawValue instanceof Number n) {
            int val = (int) Math.round(n.doubleValue());
            this.experienceYears = Math.max(0, Math.min(50, val));
            return;
        }
        if (rawValue != null) {
            String str = rawValue.toString().trim();
            Matcher matcher = Pattern.compile("(\\d+(?:[.,]\\d+)?)").matcher(str);
            if (matcher.find()) {
                try {
                    double num = Double.parseDouble(matcher.group(1).replace(',', '.'));
                    int val = (int) Math.round(num);
                    this.experienceYears = Math.max(0, Math.min(50, val));
                    return;
                } catch (NumberFormatException ignored) {}
            }
        }
        this.experienceYears = 0;
    }
}