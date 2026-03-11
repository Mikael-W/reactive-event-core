package com.adeo.icetrack.web.controller;

import com.adeo.icetrack.domain.model.ZoneState;
import com.adeo.icetrack.domain.repository.ZoneStateRepository;
import com.adeo.icetrack.web.dto.ZoneHealthResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/zones")
public class ZoneHealthController {

    private final ZoneStateRepository zoneStateRepository;

    public ZoneHealthController(ZoneStateRepository zoneStateRepository) {
        this.zoneStateRepository = zoneStateRepository;
    }

    @GetMapping
    public List<ZoneHealthResponse> getAllZones() {
        return zoneStateRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/{zoneId}/health")
    public ResponseEntity<ZoneHealthResponse> getZoneHealth(@PathVariable String zoneId) {
        return zoneStateRepository.findById(zoneId)
                .map(this::toResponse)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private ZoneHealthResponse toResponse(ZoneState state) {
        return new ZoneHealthResponse(state.getZoneId(), state.getHealthStatus().name(), state.isLocked());
    }
}
