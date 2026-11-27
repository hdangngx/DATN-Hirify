package com.example.jobportal.service;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.util.concurrent.*;

@Component
@EnableScheduling
@ConditionalOnProperty(name="app.ai.hybrid-moderation.automatic-enabled",havingValue="true")
public class HybridModerationWorker {
    private static final Logger log=LoggerFactory.getLogger(HybridModerationWorker.class);
    private final HybridModerationQueue queue;
    private final ExecutorService executor;
    private final Semaphore permits;
    public HybridModerationWorker(HybridModerationQueue queue,
            @Value("${app.ai.hybrid-moderation.concurrency:1}") int concurrency) {
        if (concurrency<1 || concurrency>4) throw new IllegalArgumentException("Hybrid concurrency must be 1..4");
        this.queue=queue; this.permits=new Semaphore(concurrency);
        this.executor=Executors.newFixedThreadPool(concurrency,r -> {var t=new Thread(r,"hybrid-worker");t.setDaemon(true);return t;});
    }
    @Scheduled(fixedDelayString="${app.ai.hybrid-moderation.poll-ms:1000}")
    public void poll() {
        if (!queue.isEnabled() || !permits.tryAcquire()) return;
        try {
            var claim=queue.claim();
            if (claim==null) { permits.release(); return; }
            executor.execute(() -> {
                try { queue.process(claim); }
                catch (Exception e) { log.warn("Hybrid task {} interrupted by {}; lease recovery will retry",claim.id(),e.getClass().getSimpleName()); }
                finally { permits.release(); }
            });
        } catch (Exception e) { permits.release(); log.warn("Hybrid polling unavailable: {}",e.getClass().getSimpleName()); }
    }
    @PreDestroy public void stop() { executor.shutdownNow(); }
}
