package reactive.event.core.application;

import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.domain.event.TelemetryReceivedEvent;
import reactive.event.core.domain.model.Telemetry;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

class EventBusResilienceTest {

    @Test
    void shouldExecuteRemainingObserversWhenOneThrowsAnException() throws InterruptedException {
        EventBus eventBus = new EventBus();
        CountDownLatch latch = new CountDownLatch(2);
        AtomicInteger successCount = new AtomicInteger(0);

        eventBus.subscribe(TelemetryReceivedEvent.class, event -> {
            latch.countDown();
            throw new RuntimeException("intentional observer failure");
        });

        eventBus.subscribe(TelemetryReceivedEvent.class, event -> {
            successCount.incrementAndGet();
            latch.countDown();
        });

        eventBus.publish(new TelemetryReceivedEvent(buildTelemetry()));

        boolean completed = latch.await(2, TimeUnit.SECONDS);

        assertThat(completed).isTrue();
        assertThat(successCount.get()).isEqualTo(1);
    }

    @Test
    void shouldExecuteAllObserversEvenWhenMultipleThrow() throws InterruptedException {
        EventBus eventBus = new EventBus();
        CountDownLatch latch = new CountDownLatch(3);
        AtomicInteger reachedCount = new AtomicInteger(0);

        for (int i = 0; i < 3; i++) {
            final int index = i;
            eventBus.subscribe(TelemetryReceivedEvent.class, event -> {
                reachedCount.incrementAndGet();
                latch.countDown();
                if (index % 2 == 0) {
                    throw new RuntimeException("intentional failure from observer " + index);
                }
            });
        }

        eventBus.publish(new TelemetryReceivedEvent(buildTelemetry()));

        boolean completed = latch.await(2, TimeUnit.SECONDS);

        assertThat(completed).isTrue();
        assertThat(reachedCount.get()).isEqualTo(3);
    }

    private Telemetry buildTelemetry() {
        return new Telemetry("sensor-001", "zone-A", 5.0, 75.0, Instant.now());
    }
}
