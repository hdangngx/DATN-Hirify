package com.example.jobportal.service;

import com.example.jobportal.entity.*;
import com.example.jobportal.repository.*;
import com.example.jobportal.security.JwtTokenProvider;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import java.net.*;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.Executors;
import static org.assertj.core.api.Assertions.*;

@SuppressWarnings("null")
/** Opt-in: requires an already restored and migrated local jobportal_ml_test database.
 * Starts a real loopback Spring HTTP server; never initializes or updates database schema.
 * Synthetic fixtures are retained only in the explicitly named test database for audit.
 */
@EnabledIfEnvironmentVariable(named="HIRIFY_LIVE_HYBRID_TEST", matches="true")
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT, properties={
    "server.address=127.0.0.1", "spring.profiles.active=default",
    "spring.datasource.url=jdbc:postgresql://localhost:5432/jobportal_ml_test?ApplicationName=hirify-hybrid-verification",
    "spring.datasource.username=${HIRIFY_TEST_DB_USER}", "spring.datasource.password=${HIRIFY_TEST_DB_PASSWORD:}",
    "spring.datasource.driver-class-name=org.postgresql.Driver", "spring.sql.init.mode=never",
    "spring.jpa.hibernate.ddl-auto=validate", "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect",
    "app.ai.hybrid-moderation.enabled=true", "app.ai.hybrid-moderation.read-timeout-ms=30000",
    "app.ai.moderation.enabled=false", "app.upload.resume-dir=target/hybrid-test-uploads",
    "logging.level.org.springframework.web=INFO", "logging.level.org.hibernate.SQL=WARN"
})
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class HybridModerationPostgresIntegrationTest {
    @Autowired TestRestTemplate http;
    @Autowired JdbcTemplate jdbc;
    @Autowired JobRepository jobs;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired JwtTokenProvider jwt;
    @Autowired ObjectMapper mapper;
    private Company company;
    private final Map<String,String> tokens = new HashMap<>();
    private static HttpServer proxy;
    private static java.util.concurrent.ExecutorService executor;
    private static volatile String fault = "";

    @DynamicPropertySource static void properties(DynamicPropertyRegistry registry) throws Exception {
        proxy = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        executor = Executors.newCachedThreadPool(); proxy.setExecutor(executor);
        proxy.createContext("/v3/analyze", exchange -> {
            try {
                byte[] input = exchange.getRequestBody().readAllBytes();
                if (fault.equals("disconnect")) return;
                if (fault.equals("timeout")) { Thread.sleep(31000); return; }
                byte[] body;
                int status;
                if (fault.equals("invalid")) { body = "{invalid json".getBytes(); status = 200; }
                else {
                    var response = HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:8001/v3/analyze"))
                        .timeout(Duration.ofSeconds(35)).header("Content-Type","application/json")
                        .POST(HttpRequest.BodyPublishers.ofByteArray(input)).build(), HttpResponse.BodyHandlers.ofByteArray());
                    body = response.body(); status = response.statusCode();
                }
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(status, body.length); exchange.getResponseBody().write(body);
            } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
              finally { exchange.close(); }
        });
        proxy.start();
        registry.add("app.ai.hybrid-moderation.base-url", () -> "http://127.0.0.1:" + proxy.getAddress().getPort());
    }
    @BeforeAll void setup() {
        assertThat(jdbc.queryForObject("SELECT current_database()", String.class)).isEqualTo("jobportal_ml_test");
        String suffix = UUID.randomUUID().toString().substring(0,8);
        company = companies.save(Company.builder().name("Hybrid verification " + suffix).status("APPROVED").build());
        for (String role : List.of("ADMIN", "RECRUITER", "CANDIDATE")) {
            var user = users.save(User.builder().email("hybrid-"+role.toLowerCase()+"-"+suffix+"@example.invalid")
                .fullName("Hybrid test " + role).password("!login-disabled-synthetic-fixture")
                .isActive(true).role(roles.findByName(RoleName.valueOf("ROLE_"+role)).orElseThrow()).build());
            tokens.put(role, jwt.generateAccessToken(user.getEmail()));
        }
    }
    @AfterAll void close() { if (proxy != null) proxy.stop(0); if (executor != null) executor.shutdownNow(); }
    @BeforeEach void clearFault() { fault = ""; }
    private Job job(String description) {
        return jobs.save(Job.builder().title("Kiểm thử Hybrid Java Developer").description(description)
            .requirements("Có kinh nghiệm Java").benefits("Hợp đồng lao động đầy đủ")
            .company(company).status(JobStatus.PENDING_APPROVAL).build());
    }
    private ResponseEntity<JsonNode> request(Job job, HttpMethod method, String role) {
        var headers = new HttpHeaders();
        if (role != null) headers.setBearerAuth(tokens.get(role));
        return http.exchange("/api/v1/admin/moderation/jobs/"+job.getId()+"/hybrid", method, new HttpEntity<>(headers), JsonNode.class);
    }
    private JsonNode ok(Job job, HttpMethod method) {
        var response = request(job, method, "ADMIN");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = response.getBody().path("data");
        assertThat(data.path("manualReviewRequired").asBoolean()).isTrue();
        assertThat(data.path("automatedActionAllowed").asBoolean()).isFalse();
        assertThat(jobs.findById(job.getId()).orElseThrow().getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
        return data;
    }
    private JsonNode completed(Job job) {
        var result = ok(job, HttpMethod.POST);
        assertThat(result.path("analysisStatus").asText()).isEqualTo("COMPLETED");
        assertThat(result.path("contentHash").asText()).isEqualTo(HybridModerationService.hash(HybridModerationService.text(job)));
        var persisted = jdbc.queryForMap("SELECT content_hash,analysis_status,ml_score,result_json FROM job_moderation_assessments WHERE id=?", result.path("assessmentId").asLong());
        assertThat(persisted.get("content_hash")).isEqualTo(result.path("contentHash").asText());
        assertThat(persisted.get("analysis_status")).isEqualTo("COMPLETED");
        assertThat(persisted.get("ml_score")).isEqualTo(result.path("assessment").path("mlScore").asDouble());
        assertThat(persisted.get("result_json")).isNotNull();
        assertThat(ok(job,HttpMethod.GET)).isEqualTo(result);
        return result.path("assessment");
    }
    @Test void normalJob() { completed(job("Phát triển ứng dụng Java, làm việc tại văn phòng, lương thỏa thuận theo năng lực.")); }
    @Test void recruitmentFee() {
        var result = completed(job("Ứng viên phải đóng phí tuyển dụng 500.000 đồng trước khi phỏng vấn."));
        assertThat(result.path("ruleHits").toString()).contains("R01");
        assertThat(result.path("reviewPriority").asText()).isEqualTo("HIGH");
    }
    @Test void deposit() {
        var result = completed(job("Ứng viên phải đặt cọc 2 triệu đồng trước khi nhận việc."));
        assertThat(result.path("ruleHits").toString()).contains("R02");
    }
    @Test void negatedFee() {
        var result = completed(job("Công ty không thu phí tuyển dụng. Phỏng vấn trực tiếp tại văn phòng."));
        assertThat(result.path("ruleHits").toString()).doesNotContain("R01");
    }
    @Test void longContent() {
        var result = completed(job("Lập trình Java, kiểm thử phần mềm và phối hợp với nhóm phát triển. ".repeat(65) + "Ứng viên phải đặt cọc 2 triệu đồng trước khi nhận việc."));
        assertThat(result.path("originalTokenCount").asInt()).isGreaterThan(256);
        assertThat(result.path("windowCount").asInt()).isGreaterThan(1);
        assertThat(result.path("fullContentCovered").asBoolean()).isTrue();
        assertThat(result.path("ruleHits").toString()).contains("R02");
    }
    @Test void notAnalyzed() { assertThat(ok(job("Chưa phân tích"), HttpMethod.GET).path("analysisStatus").asText()).isEqualTo("NOT_ANALYZED"); }
    @Test void changedContentInvalidatesOldAssessment() {
        var job = job("Công việc lập trình Java tại văn phòng."); completed(job);
        job.setDescription("Nội dung đã thay đổi: ứng viên phải đặt cọc 2 triệu đồng."); jobs.save(job);
        var current = ok(job,HttpMethod.GET);
        assertThat(current.path("analysisStatus").asText()).isEqualTo("NOT_ANALYZED");
        assertThat(current.path("assessment").isNull()).isTrue();
        completed(job);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM job_moderation_assessments WHERE job_id=?", Integer.class,job.getId())).isEqualTo(2);
    }
    private void unavailable(String mode) {
        var job = job("Công việc Java để kiểm thử lỗi dịch vụ " + mode);
        completed(job); // A failed retry must supersede the old success for the same content.
        fault = mode;
        var result = ok(job,HttpMethod.POST);
        assertThat(result.path("analysisStatus").asText()).isEqualTo("UNAVAILABLE");
        assertThat(result.path("assessment").isNull()).isTrue();
        var row = jdbc.queryForMap("SELECT ml_score,result_json,review_priority FROM job_moderation_assessments WHERE id=?",result.path("assessmentId").asLong());
        assertThat(row.values()).containsOnlyNulls();
        assertThat(ok(job,HttpMethod.GET)).isEqualTo(result);
    }
    @Test void disconnectedService() { unavailable("disconnect"); }
    @Test void timeoutService() { unavailable("timeout"); }
    @Test void malformedJson() { unavailable("invalid"); }
    @Test void authorization() {
        var job = job("Kiểm thử phân quyền");
        for (HttpMethod method : List.of(HttpMethod.GET,HttpMethod.POST)) {
            for (String role : List.of("RECRUITER","CANDIDATE"))
                assertThat(request(job,method,role).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
            assertThat(request(job,method,null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }
        assertThat(jdbc.queryForObject("SELECT count(*) FROM job_moderation_assessments WHERE job_id=?",Integer.class,job.getId())).isZero();
    }
}
