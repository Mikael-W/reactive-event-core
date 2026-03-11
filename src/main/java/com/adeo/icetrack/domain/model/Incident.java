package com.adeo.icetrack.domain.model;

import java.time.Instant;
import java.util.UUID;

public record Incident(
        String id,
        String zoneId,
        double temperature,
        Instant detectedAt) {

    public static Incident create(String zoneId, double temperature) {
        return new Incident(UUID.randomUUID().toString(), zoneId, temperature, Instant.now());
    }
}
