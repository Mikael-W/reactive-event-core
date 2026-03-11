package com.adeo.icetrack.domain.event;

public sealed interface DomainEvent
        permits TelemetryReceivedEvent, CriticalTemperatureDetectedEvent {
}
