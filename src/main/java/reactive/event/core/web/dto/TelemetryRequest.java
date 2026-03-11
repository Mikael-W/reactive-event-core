package reactive.event.core.web.dto;

import jakarta.validation.constraints.NotNull;

public record TelemetryRequest(
        @NotNull Double temp,
        @NotNull Double humidity) {
}
