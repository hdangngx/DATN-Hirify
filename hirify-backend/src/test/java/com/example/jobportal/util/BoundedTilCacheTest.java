package com.example.jobportal.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;

class BoundedTtlCacheTest {

    @Test
    @DisplayName("Trả về giá trị khi còn trong TTL và tự động hết hạn khi vượt TTL")
    void expiresEntriesAfterTtl() {
        AtomicLong fakeNow = new AtomicLong(1_000L);
        BoundedTtlCache<String, String> cache = new BoundedTtlCache<>(10, 5_000L, fakeNow::get);

        cache.put("k1", "v1");
        assertThat(cache.get("k1")).isEqualTo("v1");

        fakeNow.addAndGet(4_999L);
        assertThat(cache.get("k1")).isEqualTo("v1");

        fakeNow.addAndGet(1L); // Đúng mốc hết hạn 6_000L
        assertThat(cache.get("k1")).isNull();
        assertThat(cache.size()).isZero();
    }

    @Test
    @DisplayName("Loại bỏ phần tử ít dùng nhất (LRU) khi vượt quá maxEntries")
    void evictsLeastRecentlyUsedWhenCapacityExceeded() {
        AtomicLong fakeNow = new AtomicLong(1_000L);
        BoundedTtlCache<String, String> cache = new BoundedTtlCache<>(2, 60_000L, fakeNow::get);

        cache.put("a", "1");
        cache.put("b", "2");
        // Truy cập lại "a" để "b" trở thành phần tử LRU
        assertThat(cache.get("a")).isEqualTo("1");

        cache.put("c", "3");

        assertThat(cache.get("b")).isNull();
        assertThat(cache.get("a")).isEqualTo("1");
        assertThat(cache.get("c")).isEqualTo("3");
        assertThat(cache.size()).isEqualTo(2);
    }

    @Test
    @DisplayName("removeIf xóa chính xác các key theo điều kiện invalidate candidate/job")
    void removeIfEvictsMatchingKeys() {
        BoundedTtlCache<String, String> cache = new BoundedTtlCache<>(10, 60_000L);
        cache.put("c10_111_j5_222", "m1");
        cache.put("c10_111_j6_333", "m2");
        cache.put("c20_444_j5_222", "m3");

        cache.removeIf(k -> k.startsWith("c10_"));

        assertThat(cache.get("c10_111_j5_222")).isNull();
        assertThat(cache.get("c10_111_j6_333")).isNull();
        assertThat(cache.get("c20_444_j5_222")).isEqualTo("m3");
    }
}