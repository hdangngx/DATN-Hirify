package com.example.jobportal.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import static org.assertj.core.api.Assertions.*;

class HybridModerationClientTest {
    private final ObjectMapper mapper = new ObjectMapper();
    private ObjectNode fixture() throws Exception {
        try (var in = getClass().getResourceAsStream("/hybrid-v6-response.json")) {
            return (ObjectNode) mapper.readTree(in);
        }
    }
    @Test void acceptsRealLocalServiceContract() throws Exception {
        var result = HybridModerationClient.parse(fixture());
        assertThat(result.windowCount()).isEqualTo(1);
        assertThat(result.ruleHits()).isEmpty();
        assertThat(result.modelInfo().scoreType()).isEqualTo("uncalibrated_risk_score");
    }
    @Test void rejectsIncompatibleOrUnsafeContracts() throws Exception {
        for (String field : new String[]{"analysis_version", "review_priority"}) {
            var root = fixture(); root.put(field, "unsupported");
            assertThatThrownBy(() -> HybridModerationClient.parse(root)).isInstanceOf(IllegalArgumentException.class);
        }
        var root = fixture(); root.put("automated_action_allowed", true);
        assertThatThrownBy(() -> HybridModerationClient.parse(root)).isInstanceOf(IllegalArgumentException.class);
        var uncovered = fixture(); ((ObjectNode) uncovered.get("ml")).put("full_content_covered", false);
        assertThatThrownBy(() -> HybridModerationClient.parse(uncovered)).isInstanceOf(IllegalArgumentException.class);
    }
    @Test void rejectsContradictorySignalAndWrongWindowSize() throws Exception {
        var root = fixture(); ((ObjectNode) root.get("ml")).put("review_signal", "SAFE");
        assertThatThrownBy(() -> HybridModerationClient.parse(root)).isInstanceOf(IllegalArgumentException.class);
        var wrong = fixture(); ((ObjectNode) wrong.path("ml").path("model_info")).put("max_length", 256);
        assertThatThrownBy(() -> HybridModerationClient.parse(wrong)).isInstanceOf(IllegalArgumentException.class);
    }
    @Test void restrictsEndpointAndDoesNotInventScores() {
        for (String url : new String[]{"https://127.0.0.1:8001", "http://example.com:8001", "http://localhost:8001/path", "http://u:p@localhost:8001"})
            assertThatThrownBy(() -> HybridModerationClient.localEndpoint(url)).isInstanceOf(IllegalArgumentException.class);
        assertThat(HybridModerationClient.localEndpoint("http://ml-hybrid-v6:8006").toString())
                .isEqualTo("http://ml-hybrid-v6:8006/v6/analyze");
        var disabled = new HybridModerationClient(mapper, false, "http://127.0.0.1:1", 20, 20);
        assertThat(disabled.analyze("hello").status()).isEqualTo("DISABLED");
        var enabled = new HybridModerationClient(mapper, true, "http://127.0.0.1:1", 20, 20);
        assertThat(enabled.analyze("hello").assessment()).isNull();
        assertThat(enabled.analyze("x".repeat(20001)).status()).isEqualTo("UNAVAILABLE");
    }
    @Test void malformedJsonAndTimeoutHaveNoScore() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v6/analyze", exchange -> {
            exchange.getRequestBody().readAllBytes();
            byte[] body = "{broken".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body); exchange.close();
        });
        server.start();
        try {
            var client = new HybridModerationClient(mapper, true, "http://127.0.0.1:" + server.getAddress().getPort(), 100, 100);
            assertThat(client.analyze("test content").status()).isEqualTo("UNAVAILABLE");
            server.removeContext("/v6/analyze");
            server.createContext("/v6/analyze", exchange -> {
                try { Thread.sleep(300); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                exchange.close();
            });
            var result = client.analyze("test content");
            assertThat(result.status()).isEqualTo("UNAVAILABLE");
            assertThat(result.assessment()).isNull();
        } finally { server.stop(0); }
    }
    @Test void classifiesHttpFailuresForBoundedRetries() throws Exception {
        for (int status : new int[]{400, 401, 422, 408, 429, 500, 503}) {
            var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/v6/analyze", e -> {
                e.getRequestBody().readAllBytes(); e.sendResponseHeaders(status, -1); e.close();
            }); server.start();
            try {
                var client = new HybridModerationClient(mapper, true, "http://127.0.0.1:"+server.getAddress().getPort(), 100, 100);
                var result = client.analyze("test classification");
                assertThat(result.assessment()).isNull();
                assertThat(result.retryable()).isEqualTo(status == 408 || status == 429 || status >= 500);
                assertThat(result.errorCode()).isEqualTo("HTTP_"+status);
            } finally { server.stop(0); }
        }
    }
}
