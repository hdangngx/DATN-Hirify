package com.example.jobportal.util;

import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.function.LongSupplier;
import java.util.function.Predicate;

/**
 * Bộ nhớ đệm Thread-safe giới hạn dung lượng (LRU) kèm thời gian hết hạn (TTL).
 * Tránh rò rỉ bộ nhớ (Memory Leak) khi số lượng công việc và CV tăng liên tục.
 */
public class BoundedTtlCache<K, V> {

    private final int maxEntries;
    private final long ttlMillis;
    private final LongSupplier clock;
    private final LinkedHashMap<K, CacheEntry<V>> map;

    public BoundedTtlCache(int maxEntries, long ttlMillis) {
        this(maxEntries, ttlMillis, System::currentTimeMillis);
    }

    public BoundedTtlCache(int maxEntries, long ttlMillis, LongSupplier clock) {
        if (maxEntries <= 0) {
            throw new IllegalArgumentException("maxEntries must be > 0");
        }
        if (ttlMillis <= 0) {
            throw new IllegalArgumentException("ttlMillis must be > 0");
        }
        this.maxEntries = maxEntries;
        this.ttlMillis = ttlMillis;
        this.clock = Objects.requireNonNull(clock, "clock must not be null");
        // accessOrder = true để phần tử ít được truy cập nhất (LRU) luôn nằm ở đầu danh sách
        this.map = new LinkedHashMap<>(16, 0.75f, true);
    }

    public synchronized V get(K key) {
        if (key == null) {
            return null;
        }
        CacheEntry<V> entry = map.get(key);
        if (entry == null) {
            return null;
        }
        long now = clock.getAsLong();
        if (now >= entry.expiresAt) {
            map.remove(key);
            return null;
        }
        return entry.value;
    }

    public synchronized void put(K key, V value) {
        if (key == null || value == null) {
            return;
        }
        long now = clock.getAsLong();

        // Dọn các phần tử đã hết hạn TTL trước khi kiểm tra ngưỡng dung lượng
        if (map.size() >= maxEntries) {
            purgeExpiredInternal(now);
        }
        // Nếu vẫn đầy và là key mới -> loại bỏ phần tử LRU ở đầu LinkedHashMap
        if (!map.containsKey(key) && map.size() >= maxEntries) {
            Iterator<Map.Entry<K, CacheEntry<V>>> it = map.entrySet().iterator();
            if (it.hasNext()) {
                it.next();
                it.remove();
            }
        }

        map.put(key, new CacheEntry<>(value, now + ttlMillis));
    }

    public synchronized void remove(K key) {
        if (key != null) {
            map.remove(key);
        }
    }

    public synchronized void removeIf(Predicate<K> keyFilter) {
        if (keyFilter == null) {
            return;
        }
        long now = clock.getAsLong();
        map.entrySet().removeIf(entry ->
                now >= entry.getValue().expiresAt || keyFilter.test(entry.getKey())
        );
    }

    public synchronized void clear() {
        map.clear();
    }

    public synchronized int size() {
        purgeExpiredInternal(clock.getAsLong());
        return map.size();
    }

    private void purgeExpiredInternal(long now) {
        map.entrySet().removeIf(entry -> now >= entry.getValue().expiresAt);
    }

    private record CacheEntry<V>(V value, long expiresAt) {}
}