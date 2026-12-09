package com.example.jobportal.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import static org.assertj.core.api.Assertions.assertThat;

@EnabledIfEnvironmentVariable(
    named = "RUN_HYBRID_V6_LIVE",
    matches = "true"
)
class HybridModerationV6LiveTest {

    private final HybridModerationClient client =
        new HybridModerationClient(
            new ObjectMapper(),
            true,
            "http://127.0.0.1:8006",
            2000,
            30000
        );

    @Test
    void analyzesRiskyJob() {
        var result = client.analyze(
            "Tuyển cộng tác viên online. Việc nhẹ lương cao. "
            + "Ứng viên phải đặt cọc trước khi nhận việc "
            + "và nạp tiền để làm nhiệm vụ."
        );

        assertThat(result.status()).isEqualTo("COMPLETED");
        assertThat(result.assessment()).isNotNull();

        var a = result.assessment();

        assertThat(a.analysisVersion()).isEqualTo("6.0.0");
        assertThat(a.reviewPriority()).isEqualTo("HIGH");
        assertThat(a.fullContentCovered()).isTrue();

        System.out.println("V6_LIVE_RISK_OK: " + a.mlScore());
    }

    @Test
    void analyzesLongJobWithoutTruncation() {
        String text = (
            "Công ty tuyển nhân viên phát triển phần mềm. "
            + "Yêu cầu kinh nghiệm Java và cơ sở dữ liệu. "
        ).repeat(100);

        var result = client.analyze(text);

        assertThat(result.status()).isEqualTo("COMPLETED");
        assertThat(result.assessment()).isNotNull();

        var a = result.assessment();

        assertThat(a.analysisVersion()).isEqualTo("6.0.0");
        assertThat(a.windowCount()).isGreaterThan(1);
        assertThat(a.fullContentCovered()).isTrue();

        System.out.println("V6_LIVE_FULLTEXT_OK: " + a.windowCount());
    }
}
