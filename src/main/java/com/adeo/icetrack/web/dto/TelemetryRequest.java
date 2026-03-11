package com.adeo.icetrack.web.dto;

import jakarta.validation.constraints.NotNull;

public record TelemetryRequest(
        @NotNull Double temp,
        @NotNull Double humidity) {
}
