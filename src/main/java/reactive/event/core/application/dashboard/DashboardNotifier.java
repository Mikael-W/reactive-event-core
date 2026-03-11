package reactive.event.core.application.dashboard;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.domain.event.CriticalTemperatureDetectedEvent;
import reactive.event.core.domain.event.TelemetryReceivedEvent;
import reactive.event.core.domain.model.ZoneState;
import reactive.event.core.domain.repository.ZoneStateRepository;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class DashboardNotifier {

    private static final Logger log = LoggerFactory.getLogger(DashboardNotifier.class);

    private final EventBus eventBus;
    private final ZoneStateRepository zoneStateRepository;
    private final Map<String, SseEmitter> emitters = new ConcurrentHashMap<>();

    public DashboardNotifier(EventBus eventBus, ZoneStateRepository zoneStateRepository) {
        this.eventBus = eventBus;
        this.zoneStateRepository = zoneStateRepository;
    }

    @PostConstruct
    public void register() {
        eventBus.subscribe(TelemetryReceivedEvent.class, event -> pushZoneUpdate(event.telemetry().zoneId()));
        eventBus.subscribe(CriticalTemperatureDetectedEvent.class, event -> {
            try {
                Thread.sleep(100);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            pushZoneUpdate(event.zoneId());
        });
    }

    public SseEmitter createEmitter(String clientId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);

        emitter.onCompletion(() -> emitters.remove(clientId));
        emitter.onTimeout(() -> emitters.remove(clientId));
        emitter.onError(e -> emitters.remove(clientId));

        emitters.put(clientId, emitter);

        sendCurrentSnapshot(emitter);

        return emitter;
    }

    private void pushZoneUpdate(String zoneId) {
        zoneStateRepository.findById(zoneId).ifPresent(state -> {
            ZoneHealthPayload payload = ZoneHealthPayload.from(state);
            emitters.forEach((clientId, emitter) -> {
                try {
                    emitter.send(SseEmitter.event()
                            .name("zone-update")
                            .data(payload));
                } catch (IOException e) {
                    log.warn("SSE emitter [{}] disconnected, removing.", clientId);
                    emitters.remove(clientId);
                }
            });
        });
    }

    public void broadcastReset() {
        emitters.forEach((clientId, emitter) -> {
            try {
                emitter.send(SseEmitter.event().name("reset").data("{}"));
            } catch (IOException e) {
                emitters.remove(clientId);
            }
        });
    }

    private void sendCurrentSnapshot(SseEmitter emitter) {
        zoneStateRepository.findAll().forEach(state -> {
            try {
                emitter.send(SseEmitter.event()
                        .name("zone-update")
                        .data(ZoneHealthPayload.from(state)));
            } catch (IOException e) {
                log.warn("Failed to send initial snapshot to new SSE client.");
            }
        });
    }

    public record ZoneHealthPayload(String zoneId, String status, boolean locked) {
        public static ZoneHealthPayload from(ZoneState state) {
            return new ZoneHealthPayload(state.getZoneId(), state.getHealthStatus().name(), state.isLocked());
        }
    }
}
