package com.adeo.icetrack.domain.event;

import com.adeo.icetrack.domain.model.Telemetry;

import java.time.Instant;

public record TelemetryReceivedEvent(Telemetry telemetry, Instant occurredAt) implements DomainEvent {

    public TelemetryReceivedEvent(Telemetry telemetry) {
        this(telemetry, Instant.now());
    }
}
