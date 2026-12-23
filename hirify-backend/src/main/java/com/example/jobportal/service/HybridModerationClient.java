package com.example.jobportal.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestClientException;
import com.fasterxml.jackson.core.JsonProcessingException;

import java.net.URI;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Local or internal-network v6 contract. Never maps a score to a fraud verdict. */
@Service
@SuppressWarnings("null")
public class HybridModerationClient {
    private static final Logger log = LoggerFactory.getLogger(HybridModerationClient.class);
    private static final Set<String> RULE_IDS = Set.of("R01", "R02", "R03", "R04", "R05", "R06");
    private static final Set<String> DEFAULT_ALLOWED_HOSTS = Set.of("127.0.0.1", "localhost", "ml-hybrid-v6", "hirify-ml-v6");
    private static final String SCOPE = "EXPLORATORY_EMSCAD_VIRECAX_BINARY_TEST";
    private final boolean enabled;
    private final String baseUrl;
    private final Set<String> allowedHosts;
    private final RestClient client;
    private final ObjectMapper mapper;

    public HybridModerationClient(ObjectMapper mapper,
            boolean enabled,
            String baseUrl,
            int connectTimeout,
            int readTimeout) {
        this(mapper, enabled, baseUrl, connectTimeout, readTimeout, DEFAULT_ALLOWED_HOSTS);
    }

    @Autowired
    public HybridModerationClient(ObjectMapper mapper,
            @Value("${app.ai.hybrid-moderation.enabled:false}") boolean enabled,
            @Value("${app.ai.hybrid-moderation.base-url:http://127.0.0.1:8006}") String baseUrl,
            @Value("${app.ai.hybrid-moderation.connect-timeout-ms:2000}") int connectTimeout,
            @Value("${app.ai.hybrid-moderation.read-timeout-ms:30000}") int readTimeout,
            @Value("${app.ai.hybrid-moderation.allowed-hosts:127.0.0.1,localhost,ml-hybrid-v6,hirify-ml-v6}") List<String> allowedHosts) {
        this(mapper, enabled, baseUrl, connectTimeout, readTimeout, normalizeHosts(allowedHosts));
    }

    private HybridModerationClient(ObjectMapper mapper,
            boolean enabled,
            String baseUrl,
            int connectTimeout,
            int readTimeout,
            Set<String> allowedHosts) {
        this.mapper = mapper;
        this.enabled = enabled;
        this.baseUrl = baseUrl;
        this.allowedHosts = allowedHosts.isEmpty() ? DEFAULT_ALLOWED_HOSTS : allowedHosts;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Math.max(1, connectTimeout));
        factory.setReadTimeout(Math.max(1, readTimeout));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    private static Set<String> normalizeHosts(List<String> hosts) {
        if (hosts == null || hosts.isEmpty()) return DEFAULT_ALLOWED_HOSTS;
        return hosts.stream()
                .filter(h -> h != null && !h.isBlank())
                .map(h -> h.trim().toLowerCase(Locale.ROOT))
                .collect(Collectors.toUnmodifiableSet());
    }

    public record RuleHit(String ruleId, String severity, String label, String reviewGuidance, int matchCount) {}
    public record ModelInfo(
            String model,
            String baseRevision,
            Integer bestEpoch,
            int maxLength,
            Double englishThreshold,
            String scoreType,
            String scope,
            String device,
            String version,
            String language,
            Double threshold,
            Integer overlap,
            String aggregation) {

        public ModelInfo(String model, String baseRevision,
                         int bestEpoch, int maxLength,
                         double englishThreshold, String scoreType,
                         String scope, String device) {
            this(model, baseRevision, bestEpoch, maxLength,
                 englishThreshold, scoreType, scope, device,
                 null, null, null, null, null);
        }
    }

    public record Assessment(String analysisVersion, double mlScore, String mlSignal, int windowCount,
                             int originalTokenCount, int coveredContentTokens, boolean fullContentCovered,
                             ModelInfo modelInfo, String ruleVersion, List<RuleHit> ruleHits,
                             String reviewPriority, List<String> priorityReasons, String priorityPolicyVersion) {}
    public record Result(String status, String message, Assessment assessment, boolean retryable, String errorCode) {
        public Result(String status, String message, Assessment assessment) { this(status,message,assessment,false,null); }
        public static Result failed(String code, String message, boolean retryable) {
            return new Result("UNAVAILABLE",message,null,retryable,code);
        }
        public static Result unavailable(String message) { return new Result("UNAVAILABLE", message, null); }
        public static Result disabled() { return new Result("DISABLED", "Hybrid moderation is disabled.", null); }
        public static Result completed(Assessment assessment) {
            return new Result("COMPLETED", "Experimental review signal only.", assessment);
        }
    }

    public boolean isEnabled() { return enabled; }

    public Result analyze(String text) {
        if (!enabled) return Result.disabled();
        // Deliberate conservative local input limit; never truncate the submitted content.
        if (text == null || text.isBlank() || text.length() < 3 || text.length() > 20000) {
            return Result.failed("INVALID_INPUT", "Job text is blank or exceeds the supported input limit.", false);
        }
        try {
            URI endpoint = localEndpoint(baseUrl, allowedHosts);
            String body = client.post().uri(endpoint)
                    .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON)
                    .body(Map.of("text", text)).retrieve().body(String.class);
            if (body == null || body.length() > 1000000) return Result.failed("INVALID_RESPONSE", "Invalid ML response.", false);
            return Result.completed(parse(mapper.readTree(body)));
        } catch (RestClientResponseException ex) {
            log.warn("Hybrid moderation unavailable: HTTP {}", ex.getStatusCode().value());
            int status = ex.getStatusCode().value();
            return Result.failed("HTTP_" + status, "ML service returned HTTP " + status + ".",
                    status == 408 || status == 429 || status >= 500);
        } catch (JsonProcessingException | IllegalArgumentException ex) {
            return Result.failed("INVALID_RESPONSE", "ML service returned an incompatible response.", false);
        } catch (RestClientException ex) {
            return Result.failed("TRANSPORT_ERROR", "ML service unavailable or request timed out.", true);
        } catch (Exception ex) {
            // Never include job text, a response body, or secrets in logs or public errors.
            log.warn("Hybrid moderation unavailable: {}", ex.getClass().getSimpleName());
            return Result.failed("INTERNAL_ERROR", "ML service unavailable or returned an incompatible response.", false);
        }
    }

    static URI localEndpoint(String base) {
        return localEndpoint(base, DEFAULT_ALLOWED_HOSTS);
    }

    static URI localEndpoint(String base, Set<String> allowedHosts) {
        URI u = URI.create(base);
        String host = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.ROOT);
        if (!"http".equalsIgnoreCase(u.getScheme()) ||
                !allowedHosts.contains(host) ||
                u.getPort() < 1 || u.getUserInfo() != null || u.getQuery() != null || u.getFragment() != null ||
                !(u.getPath().isEmpty() || "/".equals(u.getPath()))) {
            throw new IllegalArgumentException("Experimental ML URL must be local/internal HTTP with an explicit port.");
        }
        return u.resolve("/v6/analyze");
    }

    static Assessment parse(JsonNode root) {
        require(root != null && root.isObject(), "response");
        String version = string(root, "analysis_version", 32);
        require("6.0.0".equals(version), "analysis version");
        manualOnly(root);

        JsonNode ml = root.path("ml");

        require(ml.path("full_content_covered").isBoolean()
                && ml.path("full_content_covered").booleanValue(),
                "coverage");

        require(ml.path("truncated").isBoolean()
                && !ml.path("truncated").booleanValue(),
                "truncation");

        int content = positiveInt(ml, "content_token_count");
        int covered = positiveInt(ml, "covered_content_tokens");
        int windows = positiveInt(ml, "window_count");
        int tokens = content;

        require(covered == content && windows <= 128,
                "window coverage");

        int expectedWindows =
                1 + (Math.max(0, content - 510) + 381) / 382;

        require(windows == expectedWindows, "window count");

        require(positiveInt(ml, "window_overlap_content_tokens")
                == 128, "window overlap");

        double score = score(ml, "fraud_score");
        double threshold = score(ml, "threshold");

        require(Math.abs(threshold - 0.23) < 1e-9,
                "threshold");

        String signal = string(ml, "review_signal", 80);
        boolean flagged = score >= threshold;

        require((flagged ? "FLAG_FOR_REVIEW"
                : "BELOW_THRESHOLD").equals(signal),
                "review signal");

        JsonNode model = ml.path("model_info");

        require(model.path("automated_action_allowed").isBoolean()
                && !model.path("automated_action_allowed").booleanValue(),
                "model automation");

        String modelName = string(model, "model", 150);
        String scoreType = string(model, "score_type", 100);
        String modelVersion = string(model, "version", 64);
        String language = string(model, "language", 16);
        String aggregation = string(model, "aggregation", 64);

        require("XLM-R EMSCAD + ViReCAX Full-text".equals(modelName)
                && "hybrid-v6".equals(modelVersion)
                && "vi".equals(language)
                && "uncalibrated_risk_score".equals(scoreType)
                && "learned_attention".equals(aggregation),
                "model contract");

        require(positiveInt(model, "max_length") == 512
                && positiveInt(model, "overlap") == 128,
                "model window configuration");

        require(Math.abs(score(model, "threshold") - threshold) < 1e-9,
                "model threshold consistency");

        require("vi-text-rules-0.1.0".equals(
                string(model, "rule_version", 64)),
                "model rule version");

        ModelInfo info = new ModelInfo(
                modelName, null, null, 512, null,
                scoreType, SCOPE, string(model, "device", 40),
                modelVersion, language, threshold, 128, aggregation);

        JsonNode rules = root.path("rules");
        String ruleVersion = string(rules, "rule_version", 64);
        JsonNode matches = rules.path("matches");
        require(matches.isArray() && matches.size() <= RULE_IDS.size()
                && nonnegativeInt(rules, "matched_rule_count") == matches.size(), "rule count");
        var hits = new ArrayList<RuleHit>();
        var seen = new HashSet<String>();
        for (JsonNode hit : matches) {
            String id = string(hit, "rule_id", 12);
            String severity = string(hit, "severity", 12);
            require(RULE_IDS.contains(id) && seen.add(id) && Set.of("HIGH", "MEDIUM", "LOW").contains(severity), "rule identity");
            hits.add(new RuleHit(id, severity, string(hit, "label", 400),
                    string(hit, "review_guidance", 1000), positiveInt(hit, "match_count")));
        }
        String priority = string(root, "review_priority", 16);
        String policy = "hybrid-queue-v6";
        require("vi-text-rules-0.1.0".equals(ruleVersion), "rule version");
        String expected = hits.stream().anyMatch(h -> h.severity().equals("HIGH")) ? "HIGH"
                : flagged || hits.stream().anyMatch(h -> h.severity().equals("MEDIUM")) ? "ELEVATED" : "STANDARD";
        require(expected.equals(priority), "review priority");
        JsonNode reasonsNode = root.path("priority_reasons");
        require(reasonsNode.isArray() && reasonsNode.size() <= 12, "priority reasons");
        var reasons = new ArrayList<String>();
        for (JsonNode reason : reasonsNode) {
            require(reason.isTextual() && reason.textValue().length() <= 80, "reason");
            reasons.add(reason.textValue());
        }
        var expectedReasons = new HashSet<String>();

        for (RuleHit hit : hits) {
            expectedReasons.add(hit.ruleId());
        }

        if (flagged) expectedReasons.add("ML_RISK_SIGNAL");

        require(reasons.size() == expectedReasons.size()
                && expectedReasons.equals(new HashSet<>(reasons)),
                "priority reasons consistency");

        return new Assessment(version, score, signal, windows, tokens, covered, true, info, ruleVersion,
                List.copyOf(hits), priority, List.copyOf(reasons), policy);
    }

    private static void manualOnly(JsonNode node) {
        require(node.path("manual_review_required").isBoolean() && node.path("manual_review_required").booleanValue()
                && node.path("automated_action_allowed").isBoolean() && !node.path("automated_action_allowed").booleanValue(), "manual-only contract");
    }
    private static double score(JsonNode node, String key) {
        JsonNode value = node.path(key);
        double number = value.doubleValue();
        require(value.isNumber() && Double.isFinite(number) && number >= 0 && number <= 1, key);
        return number;
    }
    private static int nonnegativeInt(JsonNode node, String key) {
        JsonNode value = node.path(key);
        require(value.isIntegralNumber() && value.canConvertToInt() && value.intValue() >= 0, key);
        return value.intValue();
    }
    private static int positiveInt(JsonNode node, String key) {
        int value = nonnegativeInt(node, key);
        require(value > 0, key);
        return value;
    }
    private static String string(JsonNode node, String key, int maxLength) {
        JsonNode value = node.path(key);
        require(value.isTextual() && !value.textValue().isBlank() && value.textValue().length() <= maxLength, key);
        return value.textValue();
    }
    private static void require(boolean condition, String field) {
        if (!condition) throw new IllegalArgumentException("Invalid hybrid response: " + field);
    }
}
