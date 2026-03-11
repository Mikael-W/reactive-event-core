package com.adeo.icetrack.web.dto;

public record ZoneHealthResponse(
        String zoneId,
        String status,
        boolean locked) {
}
