package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.entity.CandidateInfo;
import com.example.jobportal.entity.Resume;
import com.example.jobportal.entity.SecurityRiskLevel;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.repository.CandidateProfileRepository;
import com.example.jobportal.repository.ResumeRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.service.CandidateService;
import com.example.jobportal.service.CvExtractorService;
import com.example.jobportal.service.CvParsingService;
import com.example.jobportal.service.SecurityTransformerScannerService;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToMany;
import org.awaitility.Awaitility;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

@SuppressWarnings("null")
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:def01_cv_parse;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.open-in-view=false",
        "app.ai.moderation.enabled=false",
        "app.ai.hybrid-moderation.enabled=false",
        "app.ai.gemini.api-key=",
        "app.ai.openai.api-key=",
        "app.upload.resume-dir=target/test-uploads/def01-resumes"
})
@ActiveProfiles("dev")
class CandidateResumeUploadAsyncIntegrationTest {

    @Autowired
    private CandidateService candidateService;

    @Autowired
    private CandidateProfileRepository candidateProfileRepository;

    @MockitoSpyBean
    private ResumeRepository resumeRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoSpyBean
    private SkillRepository skillRepository;

    @MockitoBean
    private CvExtractorService cvExtractorService;

    @MockitoBean
    private CvParsingService cvParsingService;

    @MockitoBean
    private SecurityTransformerScannerService securityScannerService;

    private MockMultipartFile samplePdf(String filename) {
        byte[] pdfBytes = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF".getBytes(StandardCharsets.UTF_8);
        return new MockMultipartFile("file", filename, "application/pdf", pdfBytes);
    }

    @Test
    void uploadResumeAsyncParsing_UpdatesLazySkillsInShortTransactionOutsideLlmAndAfterCommit() throws Exception {
        // 1. Giữ nguyên FetchType.LAZY trên CandidateInfo.skills
        ManyToMany skillsRelation = CandidateInfo.class.getDeclaredField("skills").getAnnotation(ManyToMany.class);
        assertThat(skillsRelation.fetch()).isEqualTo(FetchType.LAZY);

        String headlineBefore = candidateProfileRepository.findByIdWithSkills(1L).orElseThrow().getHeadline();

        MockMultipartFile pdf = samplePdf("def01-success.pdf");
        when(cvExtractorService.extractText(any())).thenReturn("Backend developer skilled in Docker and RESTful API");
        when(securityScannerService.scanContent(anyString(), any()))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.0, "OK"));

        AtomicBoolean txActiveDuringParsing = new AtomicBoolean(true);
        AtomicInteger committedResumeRowsObservedInAsync = new AtomicInteger(0);

        when(cvParsingService.parseCvText("Backend developer skilled in Docker and RESTful API")).thenAnswer(inv -> {
            // Gọi AI parsing phải nằm NGOÀI DB transaction
            txActiveDuringParsing.set(TransactionSynchronizationManager.isActualTransactionActive());
            // Tác vụ bất đồng bộ chỉ chạy sau afterCommit nên phải thấy dòng PARSING đã commit
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM resumes WHERE title = ? AND parsing_status = 'PARSING'",
                    Integer.class,
                    "CV DEF01 Success"
            );
            committedResumeRowsObservedInAsync.set(count != null ? count : 0);

            return CvParsedDataResponse.builder()
                    .fullName("Trần Văn Ứng")
                    .headline("Backend Engineer")
                    .desiredPosition("Senior Backend Engineer")
                    .experienceYears(3)
                    .extractedSkills(List.of("Docker", "RESTful API"))
                    .build();
        });

        ResumeResponse response = candidateService.uploadResume("candidate@gmail.com", "CV DEF01 Success", false, pdf);
        assertThat(response.getParsingStatus()).isEqualTo("PARSING");

        Awaitility.await()
                .atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> {
                    Resume updated = resumeRepository.findById(response.getId()).orElseThrow();
                    assertThat(updated.getParsingStatus()).isEqualTo("SUCCESS");
                });

        assertThat(txActiveDuringParsing.get()).isFalse();
        assertThat(committedResumeRowsObservedInAsync.get()).isEqualTo(1);

        // Kết quả phải được lưu theo từng CV nhưng KHÔNG tự động ghi đè hồ sơ ứng viên
        Resume persisted = resumeRepository.findById(response.getId()).orElseThrow();
        assertThat(persisted.getParsedData()).contains("Backend Engineer", "Docker", "RESTful API");

        CandidateInfo reloadedProfile = candidateProfileRepository.findByIdWithSkills(1L).orElseThrow();
        assertThat(reloadedProfile.getHeadline()).isEqualTo(headlineBefore);
        assertThat(reloadedProfile.getSkills())
                .extracting(Skill::getName)
                .doesNotContain("Docker", "RESTful API");
    }

    @Test
    void uploadResumeAsyncParsing_SetsResumeFailedWhenParsingThrows() {
        MockMultipartFile pdf = samplePdf("def01-parse-fail.pdf");
        when(cvExtractorService.extractText(any())).thenReturn("CV text causing AI exception");
        when(securityScannerService.scanContent(anyString(), any()))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.0, "OK"));
        when(cvParsingService.parseCvText("CV text causing AI exception"))
                .thenThrow(new RuntimeException("Simulated Gemini error"));

        ResumeResponse response = candidateService.uploadResume("candidate@gmail.com", "CV DEF01 Parse Fail", false, pdf);

        Awaitility.await()
                .atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> {
                    Resume updated = resumeRepository.findById(response.getId()).orElseThrow();
                    assertThat(updated.getParsingStatus()).isEqualTo("FAILED");
                });
    }

    @Test
    void uploadResumeAsyncParsing_RollsBackProfileUpdateAndSetsFailedWhenDbUpdateThrows() {
        MockMultipartFile pdf = samplePdf("def01-db-fail.pdf");
        String headlineBefore = candidateProfileRepository.findByIdWithSkills(1L).orElseThrow().getHeadline();

        when(cvExtractorService.extractText(any())).thenReturn("CV text triggering DB failure on Python skill");
        when(securityScannerService.scanContent(anyString(), any()))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.0, "OK"));
        when(cvParsingService.parseCvText("CV text triggering DB failure on Python skill"))
                .thenReturn(CvParsedDataResponse.builder()
                        .fullName("Trần Văn Ứng")
                        .headline("Uncommitted Headline On Failure")
                        .extractedSkills(List.of("Python"))
                        .build());

        doThrow(new RuntimeException("Simulated DB failure while saving parsed resume"))
                .when(resumeRepository).save(org.mockito.ArgumentMatchers.argThat(r ->
                        r != null && "CV DEF01 DB Fail".equals(r.getTitle()) && "SUCCESS".equals(r.getParsingStatus())));

        ResumeResponse response = candidateService.uploadResume("candidate@gmail.com", "CV DEF01 DB Fail", false, pdf);

        Awaitility.await()
                .atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> {
                    Resume updated = resumeRepository.findById(response.getId()).orElseThrow();
                    assertThat(updated.getParsingStatus()).isEqualTo("FAILED");
                });

        CandidateInfo reloadedProfile = candidateProfileRepository.findByIdWithSkills(1L).orElseThrow();
        assertThat(reloadedProfile.getHeadline()).isEqualTo(headlineBefore);
        assertThat(reloadedProfile.getSkills()).extracting(Skill::getName).doesNotContain("Python");
    }
}
