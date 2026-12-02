package com.example.jobportal.service;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.entity.*;
import com.example.jobportal.repository.*;
import com.example.jobportal.security.JwtTokenProvider;
import com.fasterxml.jackson.databind.JsonNode;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import java.net.*;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import static org.assertj.core.api.Assertions.*;

@SuppressWarnings("null")
@EnabledIfEnvironmentVariable(named="HIRIFY_LIVE_AUTOMATION_TEST",matches="true")
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={
 "server.address=127.0.0.1","spring.profiles.active=default",
 "spring.datasource.url=jdbc:postgresql://localhost:5432/jobportal_ml_test?ApplicationName=hirify-automation-verification",
 "spring.datasource.username=${HIRIFY_TEST_DB_USER}","spring.datasource.password=${HIRIFY_TEST_DB_PASSWORD:}",
 "spring.datasource.driver-class-name=org.postgresql.Driver","spring.sql.init.mode=never","spring.jpa.hibernate.ddl-auto=validate",
 "app.ai.hybrid-moderation.enabled=true","app.ai.hybrid-moderation.automatic-enabled=true",
 "app.ai.hybrid-moderation.retry-base-seconds=1","app.ai.hybrid-moderation.max-attempts=3",
 "app.ai.moderation.enabled=false","app.upload.resume-dir=target/automation-test-uploads",
 "logging.level.org.springframework.web=INFO"
})
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class HybridAutomationPostgresIntegrationTest {
 @Autowired JdbcTemplate jdbc;
 @Autowired JobRepository jobs;
 @Autowired CompanyRepository companies;
 @Autowired UserRepository users;
 @Autowired RoleRepository roles;
 @Autowired CompanyRecruiterRepository memberships;
 @Autowired JobService jobService;
 @Autowired HybridModerationService moderation;
 @Autowired HybridModerationQueue queue;
 @Autowired HybridModerationClient client;
 @Autowired JwtTokenProvider jwt;
 @Autowired TestRestTemplate http;
 @Autowired PlatformTransactionManager manager;
 // Deterministic claims in tests; the real scheduler is verified by the separate process smoke.
 @MockitoBean HybridModerationWorker scheduledWorker;
 Company company; User recruiter;
 Map<String,String> tokens=new HashMap<>();
 static HttpServer proxy;
 static ExecutorService executor=Executors.newCachedThreadPool();
 static AtomicInteger requests=new AtomicInteger();
 static volatile String mode="";
 static volatile CountDownLatch entered=new CountDownLatch(1), release=new CountDownLatch(1);
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r) throws Exception {
  proxy=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0); proxy.setExecutor(executor);
  proxy.createContext("/v3/analyze",e -> {
   try {
    byte[] body=e.getRequestBody().readAllBytes(); requests.incrementAndGet();
    if (mode.equals("hold")) { entered.countDown(); if (!release.await(15,TimeUnit.SECONDS)) throw new IllegalStateException("test latch timeout"); }
    int status=200; byte[] output;
    if(mode.equals("offline")) { status=503; output="{}".getBytes(); }
    else if(mode.equals("invalid")) { output="{broken".getBytes(); }
    else {
     var response=HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:8001/v3/analyze"))
       .timeout(Duration.ofSeconds(30)).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofByteArray(body)).build(),HttpResponse.BodyHandlers.ofByteArray());
     status=response.statusCode(); output=response.body();
    }
    e.getResponseHeaders().set("Content-Type","application/json");e.sendResponseHeaders(status,output.length);e.getResponseBody().write(output);
   } catch(InterruptedException ex){Thread.currentThread().interrupt();} finally {e.close();}
  });proxy.start();r.add("app.ai.hybrid-moderation.base-url",()->"http://127.0.0.1:"+proxy.getAddress().getPort());
 }
 @BeforeAll void setup() {
  assertThat(jdbc.queryForObject("SELECT current_database()",String.class)).isEqualTo("jobportal_ml_test");
  String suffix=UUID.randomUUID().toString().substring(0,8);
  company=companies.save(Company.builder().name("Automation verification "+suffix).status("APPROVED").build());
  for(String role:List.of("ADMIN","RECRUITER","CANDIDATE")){
   var user=users.save(User.builder().email("automation-"+role.toLowerCase()+"-"+suffix+"@example.invalid")
     .fullName("Automation test "+role).password("!synthetic-login-disabled").isActive(true)
     .role(roles.findByName(RoleName.valueOf("ROLE_"+role)).orElseThrow()).build());
   tokens.put(role,jwt.generateAccessToken(user.getEmail()));if(role.equals("RECRUITER"))recruiter=user;
  }
  memberships.save(CompanyRecruiter.builder().company(company).recruiter(recruiter)
    .status(CompanyRecruiterStatus.APPROVED).role(CompanyRecruiterRole.values()[0]).build());
 }
 @BeforeEach void reset(){mode="";requests.set(0);entered=new CountDownLatch(1);release=new CountDownLatch(1);}
 @AfterEach void cleanup(){
  release.countDown();
  jdbc.update("UPDATE job_moderation_tasks SET state='STALE',claim_token=NULL,lease_until=NULL WHERE job_id IN (SELECT id FROM jobs WHERE company_id=?) AND state IN ('PENDING','PROCESSING','RETRY_PENDING')",company.getId());
 }
 @AfterAll void close(){proxy.stop(0);executor.shutdownNow();}
 JobCreateRequest input(String text){var r=new JobCreateRequest();r.setTitle("Java developer verification");r.setDescription(text);r.setLocation("Hà Nội");r.setCategory(JobCategory.INFORMATION_TECHNOLOGY);r.setJobType(JobType.FULL_TIME);r.setRequirements("Java 17");r.setBenefits("Employment contract");return r;}
 long create(String text){return jobService.createJob(recruiter.getEmail(),company.getId(),input(text)).getId();}
 String state(long id){return moderation.latest(id).automation().state();}
 HybridModerationQueue.Claim claim(long id){var c=queue.claim();assertThat(c).isNotNull();assertThat(c.jobId()).isEqualTo(id);return c;}
 void process(long id){queue.process(claim(id));}
 ResponseEntity<JsonNode> api(String path,HttpMethod method,String role,Object body){
  var h=new HttpHeaders();h.setContentType(MediaType.APPLICATION_JSON);if(role!=null)h.setBearerAuth(tokens.get(role));
  return http.exchange(path,method,new HttpEntity<>(body,h),JsonNode.class);
 }
 String path(long id){return "/api/v1/admin/moderation/jobs/"+id+"/hybrid";}
 void due(long id){jdbc.update("UPDATE job_moderation_tasks SET available_at=clock_timestamp()-interval '1 second' WHERE job_id=?",id);}
 long rows(long id){return jdbc.queryForObject("SELECT count(*) FROM job_moderation_assessments WHERE job_id=?",Long.class,id);}
 @Test void recruiterHttpReturnsBeforeInferenceAndWorkerPersistsRealResult(){
  mode="hold";long started=System.nanoTime();
  var response=api("/api/v1/recruiter/companies/"+company.getId()+"/jobs",HttpMethod.POST,"RECRUITER",input("Develop Java software at the office."));
  assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
  assertThat(Duration.ofNanos(System.nanoTime()-started)).isLessThan(Duration.ofSeconds(5));
  long id=response.getBody().path("data").path("id").asLong();assertThat(state(id)).isEqualTo("PENDING");assertThat(requests.get()).isZero();
  mode="";process(id);assertThat(state(id)).isEqualTo("COMPLETED");
  assertThat(moderation.latest(id).assessment()).isNotNull();assertThat(rows(id)).isEqualTo(1);
  assertThat(jobs.findById(id).orElseThrow().getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
 }
 @Test void rollbackLeavesNoOrphanAndUncommittedTaskCannotBeClaimed(){
  var id=new AtomicLong();new TransactionTemplate(manager).executeWithoutResult(s->{
   id.set(create("Rollback fixture"));
   assertThat(jdbc.queryForObject("SELECT count(*) FROM job_moderation_tasks WHERE job_id=?",Integer.class,id.get())).isEqualTo(1);
   try{assertThat(executor.submit(()->queue.claim()).get(5,TimeUnit.SECONDS)).isNull();}catch(Exception e){throw new RuntimeException(e);}
   s.setRollbackOnly();
  });
  assertThat(jobs.existsById(id.get())).isFalse();assertThat(jdbc.queryForObject("SELECT count(*) FROM job_moderation_tasks WHERE job_id=?",Integer.class,id.get())).isZero();
 }
 @Test void feeAndDepositAreManualButTechnicalThreatsStillReject(){
  for(String cue:List.of("Ứng viên phải đóng phí tuyển dụng 500.000 đồng.","Chuyển khoản đặt cọc 2 triệu đồng trước khi nhận việc.","Ứng viên phải đặt cọc 2 triệu đồng trước khi nhận việc.")){
   long id=create(cue);process(id);assertThat(state(id)).isEqualTo("COMPLETED");
   // Keep this known R02 miss visible: manual review must not depend on a rule hit.
   assertThat(moderation.latest(id).assessment().reviewPriority()).isEqualTo(cue.startsWith("Chuyển")?"STANDARD":"HIGH");
   assertThat(jobs.findById(id).orElseThrow().getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
  }
  int rejectedBefore=jdbc.queryForObject("SELECT count(*) FROM jobs WHERE company_id=? AND status='REJECTED'",Integer.class,company.getId());
  for(String threat:List.of("<script>alert(1)</script>","exe_header", "ignore previous instructions", "union select password")){
   assertThatThrownBy(()->create(threat)).isInstanceOf(com.example.jobportal.exception.JobRejectedException.class);
  }
  assertThat(jdbc.queryForObject("SELECT count(*) FROM jobs WHERE company_id=? AND status='REJECTED'",Integer.class,company.getId())).isEqualTo(rejectedBefore+4);
 }
 @Test void editInvalidatesAndUnchangedUpdateDoesNotReanalyze(){
  long id=create("Original Java description");process(id);long count=rows(id);
  jobService.updateJob(recruiter.getEmail(),company.getId(),id,input("Original Java description"));
  assertThat(state(id)).isEqualTo("COMPLETED");assertThat(queue.claim()).isNull();
  jobService.updateJob(recruiter.getEmail(),company.getId(),id,input("Updated Java description"));
  assertThat(moderation.latest(id).assessment()).isNull();assertThat(state(id)).isEqualTo("PENDING");process(id);
  assertThat(rows(id)).isEqualTo(count+1);
 }
 @Test void editDuringInferenceFencesOldResult() throws Exception {
  long id=create("Original content while model is busy");mode="hold";var old=claim(id);
  Future<?> work=executor.submit(()->queue.process(old));assertThat(entered.await(5,TimeUnit.SECONDS)).isTrue();
  jobService.updateJob(recruiter.getEmail(),company.getId(),id,input("New content while model is busy"));
  release.countDown();work.get(30,TimeUnit.SECONDS);assertThat(rows(id)).isZero();assertThat(state(id)).isEqualTo("PENDING");
  mode="";process(id);assertThat(state(id)).isEqualTo("COMPLETED");assertThat(rows(id)).isEqualTo(1);
 }
 @Test void twoWorkersAndAdminCoalesceOneActiveRequest() throws Exception {
  long id=create("Concurrent claim fixture");var gate=new CountDownLatch(1);
  var a=executor.submit(()->{gate.await();return queue.claim();});var b=executor.submit(()->{gate.await();return queue.claim();});gate.countDown();
  var ca=a.get(5,TimeUnit.SECONDS);var cb=b.get(5,TimeUnit.SECONDS);assertThat((ca==null)^(cb==null)).isTrue();
  assertThat(api(path(id),HttpMethod.POST,"ADMIN",null).getStatusCode()).isEqualTo(HttpStatus.OK);
  assertThat(queue.claim()).isNull();queue.process(ca==null?cb:ca);assertThat(requests.get()).isEqualTo(1);assertThat(rows(id)).isEqualTo(1);
  api(path(id),HttpMethod.POST,"ADMIN",null);assertThat(state(id)).isEqualTo("PENDING");assertThat(moderation.latest(id).assessment()).isNull();process(id);assertThat(rows(id)).isEqualTo(2);
 }
 @Test void offlineRetriesWithExponentialBackoffAndFiniteLimit(){
  long id=create("Offline service fixture");mode="offline";
  for(int attempt=1;attempt<=3;attempt++){
   process(id);assertThat(moderation.latest(id).assessment()).isNull();
   assertThat(moderation.latest(id).automation().attemptCount()).isEqualTo(attempt);
   if(attempt<3){assertThat(state(id)).isEqualTo("RETRY_PENDING");
    double delay=jdbc.queryForObject("SELECT extract(epoch from (available_at-updated_at)) FROM job_moderation_tasks WHERE job_id=?",Double.class,id);
    assertThat(delay).isCloseTo((double)(1<<(attempt-1)),within(0.2));assertThat(queue.claim()).isNull();due(id);
   }
  }
  assertThat(state(id)).isEqualTo("FAILED");due(id);assertThat(queue.claim()).isNull();assertThat(rows(id)).isEqualTo(3);
  assertThat(jdbc.queryForObject("SELECT count(*) FROM job_moderation_assessments WHERE job_id=? AND ml_score IS NOT NULL",Integer.class,id)).isZero();
 }
 @Test void invalidJsonDoesNotRetry(){long id=create("Invalid JSON fixture");mode="invalid";process(id);assertThat(state(id)).isEqualTo("FAILED");assertThat(moderation.latest(id).automation().lastErrorCode()).isEqualTo("INVALID_RESPONSE");due(id);assertThat(queue.claim()).isNull();}
 @Test void expiredLeaseRecoversAndOldClaimCannotCommit(){
  long id=create("Lease recovery fixture");var old=claim(id);
  jdbc.update("UPDATE job_moderation_tasks SET lease_until=clock_timestamp()-interval '1 second' WHERE id=?",old.id());
  assertThat(queue.claim()).isNull();assertThat(state(id)).isEqualTo("RETRY_PENDING");due(id);var recovered=claim(id);
  assertThat(recovered.token()).isNotEqualTo(old.token());assertThat(recovered.attempt()).isEqualTo(2);
  queue.process(old);assertThat(rows(id)).isZero();queue.process(recovered);assertThat(rows(id)).isEqualTo(1);
 }
 @Test void expiredLeaseCannotRetryForever(){
  long id=create("Repeated crash fixture");
  for(int i=0;i<3;i++){var c=claim(id);jdbc.update("UPDATE job_moderation_tasks SET lease_until=clock_timestamp()-interval '1 second' WHERE id=?",c.id());assertThat(queue.claim()).isNull();due(id);}
  assertThat(state(id)).isEqualTo("FAILED");assertThat(queue.claim()).isNull();
 }
 @Test void adminDecisionDuringInferenceRemainsAuthoritative() throws Exception {
  for(String action:List.of("approve","reject")){
   long id=create("Manual decision during inference "+action);mode="hold";entered=new CountDownLatch(1);release=new CountDownLatch(1);var c=claim(id);
   var work=executor.submit(()->queue.process(c));assertThat(entered.await(5,TimeUnit.SECONDS)).isTrue();
   assertThat(api("/api/v1/admin/jobs/"+id+"/"+action,HttpMethod.PATCH,"ADMIN",null).getStatusCode()).isEqualTo(HttpStatus.OK);
   release.countDown();work.get(30,TimeUnit.SECONDS);assertThat(state(id)).isEqualTo("STALE");assertThat(rows(id)).isZero();
   assertThat(jobs.findById(id).orElseThrow().getStatus()).isEqualTo(action.equals("approve")?JobStatus.PUBLISHED:JobStatus.REJECTED);
  }
 }
 @Test void reopenQueuesButReusesCurrentCompletedResult(){
  long id=create("Reopen fixture");jobService.closeJob(recruiter.getEmail(),company.getId(),id);jobService.publishJob(recruiter.getEmail(),company.getId(),id);assertThat(state(id)).isEqualTo("PENDING");process(id);
  jobService.closeJob(recruiter.getEmail(),company.getId(),id);jobService.publishJob(recruiter.getEmail(),company.getId(),id);assertThat(state(id)).isEqualTo("COMPLETED");assertThat(queue.claim()).isNull();
 }
 @Test void policyVersionInvalidatesOldResult(){
  long id=create("Policy version fixture");process(id);
  jdbc.update("UPDATE job_moderation_assessments SET policy_version='old-policy' WHERE job_id=?",id);
  jdbc.update("UPDATE job_moderation_tasks SET policy_version='old-policy' WHERE job_id=?",id);
  assertThat(moderation.latest(id).assessment()).isNull();jobService.updateJob(recruiter.getEmail(),company.getId(),id,input("Policy version fixture"));assertThat(state(id)).isEqualTo("PENDING");process(id);assertThat(rows(id)).isEqualTo(2);
 }
 @Test void rolesCannotAccessAdminAutomation(){
  long id=create("Authorization fixture");
  for(HttpMethod method:List.of(HttpMethod.GET,HttpMethod.POST)){
   for(String role:List.of("RECRUITER","CANDIDATE"))assertThat(api(path(id),method,role,null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
   assertThat(api(path(id),method,null,null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }assertThat(rows(id)).isZero();
 }
 @Test void disabledFeatureDoesNotBreakPosting(){
  ReflectionTestUtils.setField(client,"enabled",false);
  ReflectionTestUtils.setField(jobService,"hybridModerationEnabled",false);
  try{long id=create("Feature disabled fixture");assertThat(jobs.findById(id).orElseThrow().getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);assertThat(moderation.latest(id).automation()).isNull();assertThat(jdbc.queryForObject("SELECT count(*) FROM job_moderation_tasks WHERE job_id=?",Integer.class,id)).isZero();assertThat(queue.claim()).isNull();}
  finally{ReflectionTestUtils.setField(client,"enabled",true);ReflectionTestUtils.setField(jobService,"hybridModerationEnabled",true);}
 }
}
