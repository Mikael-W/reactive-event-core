package reactive.event.core.domain.event;

import java.time.Instant;

public record CriticalTemperatureDetectedEvent(
        String zoneId,
        double temperature,
        Instant occurredAt) implements DomainEvent {

    public CriticalTemperatureDetectedEvent(String zoneId, double temperature) {
        this(zoneId, temperature, Instant.now());
    }
}
