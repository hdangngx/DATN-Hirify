package com.example.jobportal.repository;

import com.example.jobportal.entity.ChatSession;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatSessionRepository extends JpaRepository<ChatSession, Long> {
    Page<ChatSession> findByUserIdOrderByUpdatedAtDesc(Long userId, Pageable pageable);
    List<ChatSession> findByUserId(Long userId);
    Optional<ChatSession> findFirstByUserIdOrderByUpdatedAtDesc(Long userId);

    // BỔ SUNG API DÀNH CHO ADMIN: Lấy tất cả nhật ký trò chuyện AI toàn hệ thống có hỗ trợ tìm kiếm & phân trang
    @Query("""
        SELECT c FROM ChatSession c 
        LEFT JOIN c.user u 
        WHERE (:keyword IS NULL OR :keyword = '' 
            OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')) 
            OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) 
            OR LOWER(c.title) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY c.updatedAt DESC
    """)
    Page<ChatSession> findAllChatLogs(@Param("keyword") String keyword, Pageable pageable);
}