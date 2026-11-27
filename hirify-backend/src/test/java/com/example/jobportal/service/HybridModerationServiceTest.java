package com.example.jobportal.service;

import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class HybridModerationServiceTest {
    private final JobRepository jobs = mock(JobRepository.class);
    private final JobModerationAssessmentRepository assessments = mock(JobModerationAssessmentRepository.class);
    private final HybridModerationClient client = mock(HybridModerationClient.class);
    private HybridModerationService service;
    private Job job;
    @BeforeEach void setup() {
        var tx = mock(PlatformTransactionManager.class);
        when(tx.getTransaction(any())).thenAnswer(i -> new SimpleTransactionStatus());
        service = new HybridModerationService(jobs, assessments, client, new ObjectMapper(), tx);
        job = Job.builder().id(1L).title("Java").description("Original job").status(JobStatus.PENDING_APPROVAL).build();
        when(jobs.findById(1L)).thenReturn(Optional.of(job));
    }
    @Test void contentChangedWhileHttpInFlightCannotPersistStaleResult() {
        when(client.isEnabled()).thenReturn(true);
        when(client.analyze(anyString())).thenAnswer(i -> {
            job.setDescription("Changed during HTTP call");
            return HybridModerationClient.Result.unavailable("test");
        });
        when(jobs.findForUpdate(1L)).thenReturn(Optional.of(job));
        assertThatThrownBy(() -> service.analyzePendingJob(1L)).isInstanceOf(BadRequestException.class).hasMessageContaining("content changed");
        verifyNoInteractions(assessments);
    }
    @Test void statusChangedWhileHttpInFlightCannotPersistResult() {
        when(client.isEnabled()).thenReturn(true);
        when(client.analyze(anyString())).thenAnswer(i -> {
            job.setStatus(JobStatus.PUBLISHED);
            return HybridModerationClient.Result.unavailable("test");
        });
        when(jobs.findForUpdate(1L)).thenReturn(Optional.of(job));
        assertThatThrownBy(() -> service.analyzePendingJob(1L)).isInstanceOf(BadRequestException.class);
        verifyNoInteractions(assessments);
    }
    @Test void disabledDoesNotCallMlOrWriteAssessment() {
        assertThat(service.analyzePendingJob(1L).analysisStatus()).isEqualTo("DISABLED");
        verify(client,never()).analyze(anyString()); verifyNoInteractions(assessments);
    }
    @Test void onlyPendingJobsMayBeAnalyzed() {
        job.setStatus(JobStatus.PUBLISHED);
        assertThatThrownBy(() -> service.analyzePendingJob(1L)).isInstanceOf(BadRequestException.class);
        verifyNoInteractions(client, assessments);
    }
}
