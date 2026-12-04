package com.example.jobportal.service;

import com.example.jobportal.service.impl.JobModerationGatewayImpl;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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

    @ParameterizedTest
    @CsvSource({
            "SCAM,0.8,true", "SUSPICIOUS,0,true", "SAFE,1,true",
            "UNKNOWN,0.9,false", "SCAM,null,false", "SCAM,-0.1,false",
            "SCAM,1.1,false", "SCAM,1e999,false", "SCAM,\"0.9\",false"
    })
    void validatesWireDecision(String label, String confidence, boolean available) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/moderation/jobs", exchange -> {
            byte[] body = ("""
                    {"label":"%s","confidence":%s}
                    """).formatted(label, confidence).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            try (var out = exchange.getResponseBody()) {
                out.write(body);
            }
        });
        server.start();
        try {
            ReflectionTestUtils.setField(gateway, "enabled", true);
            ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:" + server.getAddress().getPort());
            assertThat(gateway.checkJob("Hiring engineers").available()).isEqualTo(available);
        } finally {
            server.stop(0);
        }
    }

    @ParameterizedTest
    @CsvSource({"503", "401", "500"})
    void unavailableHttpKeepsManualReview(int status) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/moderation/jobs", exchange -> {
            exchange.sendResponseHeaders(status, -1);
            exchange.close();
        });
        server.start();
        try {
            ReflectionTestUtils.setField(gateway, "enabled", true);
            ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:" + server.getAddress().getPort());
            var decision = gateway.checkJob("Tuyển nhân viên kế toán");
            assertThat(decision.available()).isFalse();
            assertThat(decision.label()).isNull();
            assertThat(decision.confidence()).isNull();
        } finally {
            server.stop(0);
        }
    }

    @Test
    void binaryRiskAdapterPreservesWireContract() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var receivedKey = new java.util.concurrent.atomic.AtomicReference<String>();
        var receivedBody = new java.util.concurrent.atomic.AtomicReference<String>();
        server.createContext("/v1/moderation/jobs", exchange -> {
            receivedKey.set(exchange.getRequestHeaders().getFirst("x-api-key"));
            receivedBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] body = """
                    {"label":"SUSPICIOUS","confidence":0.6,
                     "scores":{"SAFE":0.4,"SUSPICIOUS":0.0,"SCAM":0.6},"model_version":"binary-fixture"}
                    """.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            try (var out = exchange.getResponseBody()) { out.write(body); }
        });
        server.start();
        try {
            ReflectionTestUtils.setField(gateway, "enabled", true);
            ReflectionTestUtils.setField(gateway, "apiKey", "fixture-key");
            ReflectionTestUtils.setField(gateway, "baseUrl", "http://127.0.0.1:" + server.getAddress().getPort());
            var decision = gateway.checkJob("Tuyển nhân viên kế toán");
            assertThat(decision.available()).isTrue();
            assertThat(decision.label()).isEqualTo("SUSPICIOUS");
            assertThat(decision.confidence()).isEqualTo(0.6);
            assertThat(decision.scores()).containsEntry("SCAM", 0.6).containsEntry("SUSPICIOUS", 0.0);
            assertThat(decision.modelVersion()).isEqualTo("binary-fixture");
            assertThat(receivedKey.get()).isEqualTo("fixture-key");
            assertThat(receivedBody.get()).contains("text", "Tuyển nhân viên kế toán");
        } finally {
            server.stop(0);
        }
    }
}
