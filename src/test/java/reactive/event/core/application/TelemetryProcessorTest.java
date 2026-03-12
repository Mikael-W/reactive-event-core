package reactive.event.core.application;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.application.processor.TelemetryProcessor;
import reactive.event.core.domain.event.CriticalTemperatureDetectedEvent;
import reactive.event.core.domain.model.Incident;
import reactive.event.core.domain.model.Telemetry;
import reactive.event.core.infrastructure.repository.InMemoryIncidentRepository;
import reactive.event.core.infrastructure.repository.InMemoryZoneStateRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

@DisplayName("given a telemetry processor")
class TelemetryProcessorTest {

    private static final String ZONE_ID = "zone-A";
    private static final String SENSOR_ID = "sensor-001";

    private EventBus eventBus;
    private InMemoryZoneStateRepository zoneStateRepository;
    private InMemoryIncidentRepository incidentRepository;
    private TelemetryProcessor processor;

    @BeforeEach
    void setUp() {
        eventBus = new EventBus();
        zoneStateRepository = new InMemoryZoneStateRepository();
        incidentRepository = new InMemoryIncidentRepository();
        processor = new TelemetryProcessor(eventBus, zoneStateRepository);

        eventBus.subscribe(CriticalTemperatureDetectedEvent.class, event ->
                incidentRepository.save(Incident.create(event.zoneId(), event.temperature()))
        );
    }

    private Telemetry telemetry(double temp) {
        return new Telemetry(SENSOR_ID, ZONE_ID, temp, 75.0, Instant.now());
    }

    @Nested
    @DisplayName("when three consecutive readings are above 4°C")
    class WhenThreeConsecutiveHighReadings {

        @Test
        @DisplayName("then a CriticalTemperatureDetectedEvent is published and one incident is stored")
        void thenEventPublishedAndIncidentStored() throws InterruptedException {
            CountDownLatch latch = new CountDownLatch(1);
            eventBus.subscribe(CriticalTemperatureDetectedEvent.class, event -> latch.countDown());

            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));
            processor.process(telemetry(6.0));

            boolean eventFired = latch.await(2, TimeUnit.SECONDS);
            assertThat(eventFired).isTrue();

            await().atMost(Duration.ofSeconds(2))
                    .untilAsserted(() -> assertThat(incidentRepository.findAll()).hasSize(1));
            List<Incident> incidents = incidentRepository.findAll();
            assertThat(incidents.getFirst().zoneId()).isEqualTo(ZONE_ID);
        }
    }

    @Nested
    @DisplayName("when a normal reading occurs after two high readings")
    class WhenNormalReadingResetsCounter {

        @Test
        @DisplayName("then the consecutive counter is reset to zero")
        void thenConsecutiveCounterIsZero() {
            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));
            processor.process(telemetry(2.0));

            assertThat(zoneStateRepository.findById(ZONE_ID))
                    .isPresent()
                    .get()
                    .satisfies(state -> assertThat(state.getConsecutiveHighTemp()).isZero());
        }

        @Test
        @DisplayName("then no incident is triggered when high readings resume without three consecutive")
        void thenNoIncidentWhenHighReadingsResume() throws InterruptedException {
            AtomicBoolean eventFired = new AtomicBoolean(false);
            eventBus.subscribe(CriticalTemperatureDetectedEvent.class, event -> eventFired.set(true));

            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));
            processor.process(telemetry(2.0));
            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));

            Thread.sleep(200);

            assertThat(eventFired.get()).isFalse();
            assertThat(incidentRepository.findAll()).isEmpty();
        }
    }

    @Nested
    @DisplayName("when only one or two high readings are sent")
    class WhenFewerThanThreeHighReadings {

        @Test
        @DisplayName("then no CriticalTemperatureDetectedEvent is published")
        void thenNoEventPublished() throws InterruptedException {
            AtomicBoolean eventFired = new AtomicBoolean(false);
            eventBus.subscribe(CriticalTemperatureDetectedEvent.class, event -> eventFired.set(true));

            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));

            Thread.sleep(200);

            assertThat(eventFired.get()).isFalse();
            assertThat(incidentRepository.findAll()).isEmpty();
        }

        @Test
        @DisplayName("then the consecutive counter reflects the number of high readings")
        void thenConsecutiveCounterReflectsHighReadings() {
            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));

            assertThat(zoneStateRepository.findById(ZONE_ID))
                    .isPresent()
                    .get()
                    .satisfies(state -> {
                        assertThat(state.getConsecutiveHighTemp()).isEqualTo(2);
                        assertThat(state.isLocked()).isFalse();
                    });
        }
    }

    @Nested
    @DisplayName("when temperature drops below threshold after partial high readings")
    class WhenTemperatureDropsBelowThreshold {

        @Test
        @DisplayName("then the consecutive counter is reset to zero")
        void thenConsecutiveCounterResetsToZero() {
            processor.process(telemetry(5.0));
            processor.process(telemetry(5.5));
            processor.process(telemetry(2.0));

            assertThat(zoneStateRepository.findById(ZONE_ID))
                    .isPresent()
                    .get()
                    .satisfies(state -> assertThat(state.getConsecutiveHighTemp()).isZero());
        }
    }
}
