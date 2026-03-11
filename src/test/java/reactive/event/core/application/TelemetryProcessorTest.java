package reactive.event.core.application;

import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.application.processor.TelemetryProcessor;
import reactive.event.core.domain.event.CriticalTemperatureDetectedEvent;
import reactive.event.core.domain.model.Incident;
import reactive.event.core.domain.model.Telemetry;
import reactive.event.core.infrastructure.repository.InMemoryIncidentRepository;
import reactive.event.core.infrastructure.repository.InMemoryZoneStateRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class TelemetryProcessorTest {

    private static final String ZONE = "zone-A";
    private static final String SENSOR = "sensor-001";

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

    @Test
    void shouldTriggerIncidentAfterThreeConsecutiveHighTemperatureReadings() throws InterruptedException {
        CountDownLatch latch = new CountDownLatch(1);
        eventBus.subscribe(CriticalTemperatureDetectedEvent.class, event -> latch.countDown());

        processor.process(telemetry(5.0));
        processor.process(telemetry(5.5));
        processor.process(telemetry(6.0));

        boolean eventFired = latch.await(2, TimeUnit.SECONDS);

        assertThat(eventFired).isTrue();
        List<Incident> incidents = incidentRepository.findAll();
        assertThat(incidents).hasSize(1);
        assertThat(incidents.getFirst().zoneId()).isEqualTo(ZONE);
    }

    @Test
    void shouldNotTriggerIncidentWhenCounterIsResetByNormalReading() throws InterruptedException {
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

    @Test
    void shouldResetConsecutiveCounterWhenTemperatureDropsBelowThreshold() {
        processor.process(telemetry(5.0));
        processor.process(telemetry(5.5));

        assertThat(zoneStateRepository.findById(ZONE))
                .isPresent()
                .get()
                .satisfies(state -> {
                    assertThat(state.getConsecutiveHighTemp()).isEqualTo(2);
                    assertThat(state.isLocked()).isFalse();
                });

        processor.process(telemetry(2.0));

        assertThat(zoneStateRepository.findById(ZONE))
                .isPresent()
                .get()
                .satisfies(state -> assertThat(state.getConsecutiveHighTemp()).isZero());
    }

    private Telemetry telemetry(double temp) {
        return new Telemetry(SENSOR, ZONE, temp, 75.0, Instant.now());
    }
}
