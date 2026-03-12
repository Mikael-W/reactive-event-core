package reactive.event.core.application;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.domain.event.TelemetryReceivedEvent;
import reactive.event.core.domain.model.Telemetry;

import java.time.Instant;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("given an event bus")
class EventBusResilienceTest {

    private EventBus eventBus;

    @BeforeEach
    void setUp() {
        eventBus = new EventBus();
    }

    private static Telemetry telemetry() {
        return new Telemetry("sensor-001", "zone-A", 5.0, 75.0, Instant.now());
    }

    @Nested
    @DisplayName("when one observer throws an exception")
    class WhenOneObserverThrows {

        @Test
        @DisplayName("then the other observers still execute")
        void thenRemainingObserversExecute() throws InterruptedException {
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

            eventBus.publish(new TelemetryReceivedEvent(telemetry()));

            boolean completed = latch.await(2, TimeUnit.SECONDS);

            assertThat(completed).isTrue();
            assertThat(successCount.get()).isEqualTo(1);
        }
    }

    @Nested
    @DisplayName("when multiple observers throw")
    class WhenMultipleObserversThrow {

        @Test
        @DisplayName("then all observers are still invoked")
        void thenAllObserversAreInvoked() throws InterruptedException {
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

            eventBus.publish(new TelemetryReceivedEvent(telemetry()));

            boolean completed = latch.await(2, TimeUnit.SECONDS);

            assertThat(completed).isTrue();
            assertThat(reachedCount.get()).isEqualTo(3);
        }
    }

    @Nested
    @DisplayName("when an event is published and no observer throws")
    class WhenEventPublishedAndNoFailure {

        @Test
        @DisplayName("then all subscribers receive the event")
        void thenAllSubscribersReceiveEvent() throws InterruptedException {
            CountDownLatch latch = new CountDownLatch(2);
            AtomicInteger handleCount = new AtomicInteger(0);

            eventBus.subscribe(TelemetryReceivedEvent.class, event -> {
                handleCount.incrementAndGet();
                latch.countDown();
            });
            eventBus.subscribe(TelemetryReceivedEvent.class, event -> {
                handleCount.incrementAndGet();
                latch.countDown();
            });

            eventBus.publish(new TelemetryReceivedEvent(telemetry()));

            boolean completed = latch.await(2, TimeUnit.SECONDS);

            assertThat(completed).isTrue();
            assertThat(handleCount.get()).isEqualTo(2);
        }
    }
}
