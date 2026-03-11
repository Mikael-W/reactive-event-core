package reactive.event.core.domain.event;

public sealed interface DomainEvent
        permits TelemetryReceivedEvent, CriticalTemperatureDetectedEvent {
}
