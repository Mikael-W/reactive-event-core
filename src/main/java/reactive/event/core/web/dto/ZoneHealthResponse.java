package reactive.event.core.web.dto;

public record ZoneHealthResponse(
        String zoneId,
        String status,
        boolean locked) {
}
