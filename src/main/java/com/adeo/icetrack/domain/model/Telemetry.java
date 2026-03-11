package com.adeo.icetrack.domain.model;

import java.time.Instant;

public record Telemetry(
        String sensorId,
        String zoneId,
        double temp,
        double humidity,
        Instant timestamp) {
}
