package com.example.jobportal.dto.response;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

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
}