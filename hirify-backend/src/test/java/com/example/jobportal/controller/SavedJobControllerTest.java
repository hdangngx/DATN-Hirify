package com.example.jobportal.controller;

import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.SavedJob;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SavedJobRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class SavedJobControllerTest {
    @Mock private SavedJobRepository savedJobRepository;
    @Mock private JobRepository jobRepository;
    @Mock private UserRepository userRepository;
    @Mock private UserPrincipal principal;
    @InjectMocks private SavedJobController controller;

    @Test
    void listReadsOnlyTheAuthenticatedUsersBookmarks() {
        when(principal.getId()).thenReturn(7L);
        when(savedJobRepository.findByUserIdOrderByIdDesc(7L)).thenReturn(List.of(
                SavedJob.builder().job(Job.builder().id(42L).build()).build(),
                SavedJob.builder().job(Job.builder().id(21L).build()).build()));

        var response = controller.list(principal);
        assertThat(response.getBody()).isNotNull();
        assertThat(Objects.requireNonNull(response.getBody()).getData()).containsExactly(42L, 21L);
        verify(savedJobRepository).findByUserIdOrderByIdDesc(7L);
    }

    @Test
    void saveBookmarksPublishedJobForCurrentUser() {
        when(principal.getId()).thenReturn(7L);
        var published = Job.builder().id(42L).status(JobStatus.PUBLISHED).build();
        var owner = User.builder().id(7L).build();
        when(jobRepository.findById(42L)).thenReturn(Optional.of(published));
        when(userRepository.getReferenceById(7L)).thenReturn(owner);

        controller.save(principal, 42L);

        verify(savedJobRepository).save(argThat(bookmark ->
                bookmark != null &&
                bookmark.getUser() != null &&
                Long.valueOf(7L).equals(bookmark.getUser().getId()) &&
                bookmark.getJob() != null &&
                Long.valueOf(42L).equals(bookmark.getJob().getId())));
    }

    @Test
    void saveIsIdempotent() {
        when(principal.getId()).thenReturn(7L);
        when(jobRepository.findById(42L)).thenReturn(
                Optional.of(Job.builder().id(42L).status(JobStatus.PUBLISHED).build()));
        when(savedJobRepository.existsByUserIdAndJobId(7L, 42L)).thenReturn(true);

        controller.save(principal, 42L);

        verify(savedJobRepository, never()).save(any());
    }

    @Test
    void saveDoesNotBookmarkUnpublishedJobs() {
        when(jobRepository.findById(42L)).thenReturn(
                Optional.of(Job.builder().id(42L).status(JobStatus.DRAFT).build()));

        assertThatThrownBy(() -> controller.save(principal, 42L))
                .isInstanceOf(BadRequestException.class);
        verify(savedJobRepository, never()).save(any());
    }

    @Test
    void unsaveAlwaysScopesDeletionToAuthenticatedUser() {
        when(principal.getId()).thenReturn(7L);

        controller.unsave(principal, 42L);

        verify(savedJobRepository).deleteByUserIdAndJobId(7L, 42L);
    }
}