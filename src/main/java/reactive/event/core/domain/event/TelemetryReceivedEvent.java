package reactive.event.core.domain.event;

import reactive.event.core.domain.model.Telemetry;

import java.time.Instant;

public record TelemetryReceivedEvent(Telemetry telemetry, Instant occurredAt) implements DomainEvent {

    public TelemetryReceivedEvent(Telemetry telemetry) {
        this(telemetry, Instant.now());
    }
}
