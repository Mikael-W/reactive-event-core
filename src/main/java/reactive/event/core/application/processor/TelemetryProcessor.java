package reactive.event.core.application.processor;

import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.domain.event.CriticalTemperatureDetectedEvent;
import reactive.event.core.domain.event.TelemetryReceivedEvent;
import reactive.event.core.domain.model.Telemetry;
import reactive.event.core.domain.model.ZoneState;
import reactive.event.core.domain.repository.ZoneStateRepository;
import org.springframework.stereotype.Service;

@Service
public class TelemetryProcessor {

    private static final double CRITICAL_TEMP_THRESHOLD = 4.0;
    private static final int CONSECUTIVE_READINGS_THRESHOLD = 3;

    private final EventBus eventBus;
    private final ZoneStateRepository zoneStateRepository;

    public TelemetryProcessor(EventBus eventBus, ZoneStateRepository zoneStateRepository) {
        this.eventBus = eventBus;
        this.zoneStateRepository = zoneStateRepository;
    }

    public void process(Telemetry telemetry) {
        eventBus.publish(new TelemetryReceivedEvent(telemetry));

        ZoneState state = zoneStateRepository.getOrCreate(telemetry.zoneId());

        synchronized (state) {
            if (telemetry.temp() > CRITICAL_TEMP_THRESHOLD) {
                state.incrementConsecutiveHighTemp();
                if (state.getConsecutiveHighTemp() >= CONSECUTIVE_READINGS_THRESHOLD) {
                    eventBus.publish(new CriticalTemperatureDetectedEvent(telemetry.zoneId(), telemetry.temp()));
                }
            } else {
                state.resetConsecutiveHighTemp();
            }
            zoneStateRepository.save(state);
        }
    }
}
