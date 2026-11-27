package com.example.jobportal.service;
import org.junit.jupiter.api.Test;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class HybridModerationWorkerTest {
 @Test void defaultSingleSlotDoesNotClaimWhileBusy() throws Exception {
  var queue=mock(HybridModerationQueue.class);
  when(queue.isEnabled()).thenReturn(true);
  var claim=new HybridModerationQueue.Claim(1,2,"hash","token",1);
  when(queue.claim()).thenReturn(claim);
  var entered=new CountDownLatch(1);var release=new CountDownLatch(1);
  doAnswer(i->{entered.countDown();release.await(5,TimeUnit.SECONDS);return null;}).when(queue).process(claim);
  var worker=new HybridModerationWorker(queue,1);
  try {
   worker.poll();assertThat(entered.await(2,TimeUnit.SECONDS)).isTrue();
   for(int i=0;i<5;i++)worker.poll();verify(queue,times(1)).claim();
  } finally {release.countDown();worker.stop();}
 }
 @Test void failedClaimReleasesCapacityAndDisabledDoesNotClaim(){
  var queue=mock(HybridModerationQueue.class);var worker=new HybridModerationWorker(queue,1);
  try {
   worker.poll();verify(queue,never()).claim();
   when(queue.isEnabled()).thenReturn(true);when(queue.claim()).thenThrow(new IllegalStateException("db offline")).thenReturn(null);
   worker.poll();worker.poll();verify(queue,times(2)).claim();
  } finally {worker.stop();}
 }
 @Test void rejectsUnsafeConcurrency(){
  var queue=mock(HybridModerationQueue.class);
  assertThatThrownBy(()->new HybridModerationWorker(queue,0)).isInstanceOf(IllegalArgumentException.class);
  assertThatThrownBy(()->new HybridModerationWorker(queue,5)).isInstanceOf(IllegalArgumentException.class);
 }
}
