package com.example.jobportal.service;

import com.example.jobportal.service.impl.JobModerationGatewayImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("null")
class JobModerationGatewayTest {

    private JobModerationGatewayImpl gateway;

    @BeforeEach
    void setUp() {
        gateway = new JobModerationGatewayImpl();
        ReflectionTestUtils.setField(gateway, "enabled", false);
        ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:8091");
        ReflectionTestUtils.setField(gateway, "timeoutMs", 2000);
    }

    @Test
    @DisplayName("Khi Feature Flag tắt (ml.moderation.enabled=false): Trả về unavailable, không gọi HTTP")
    void checkJob_WhenDisabled_ReturnsUnavailable() {
        JobModerationGateway.ModerationDecision decision = gateway.checkJob("Tuyển dụng kỹ sư Java");
        assertThat(decision.available()).isFalse();
        assertThat(decision.label()).isNull();
        assertThat(decision.message()).contains("đang tắt");
    }

    @Test
    @DisplayName("Khi văn bản công việc rỗng hoặc quá ngắn: Trả về unavailable mà không gây lỗi")
    void checkJob_WhenBlankText_ReturnsUnavailable() {
        ReflectionTestUtils.setField(gateway, "enabled", true);
        JobModerationGateway.ModerationDecision decision = gateway.checkJob("  ");
        assertThat(decision.available()).isFalse();
        assertThat(decision.message()).contains("quá ngắn hoặc rỗng");
    }

    @Test
    @DisplayName("Khi Service ML chưa khởi động hoặc timeout: Fail an toàn về unavailable, tuyệt đối không trả về SAFE giả mạo")
    void checkJob_WhenServiceUnreachable_FailsSafelyWithoutFabricatedSafe() {
        ReflectionTestUtils.setField(gateway, "enabled", true);
        ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:65432"); // Port không tồn tại

        JobModerationGateway.ModerationDecision decision = gateway.checkJob("Tuyển dụng nhân viên kế toán");
        assertThat(decision.available()).isFalse();
        assertThat(decision.label()).isNull();
        assertThat(decision.confidence()).isNull(); // Đảm bảo không có độ tin cậy bịa đặt
    }
}