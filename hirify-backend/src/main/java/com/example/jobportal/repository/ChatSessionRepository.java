package com.example.jobportal.repository;

import com.example.jobportal.entity.ChatSession;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatSessionRepository extends JpaRepository<ChatSession, Long> {
    Page<ChatSession> findByUserIdOrderByUpdatedAtDesc(Long userId, Pageable pageable);
    List<ChatSession> findByUserId(Long userId);
    Optional<ChatSession> findFirstByUserIdOrderByUpdatedAtDesc(Long userId);
}