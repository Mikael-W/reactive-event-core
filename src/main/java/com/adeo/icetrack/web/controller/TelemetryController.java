package com.adeo.icetrack.web.controller;

import com.adeo.icetrack.application.queue.TelemetryQueue;
import com.adeo.icetrack.domain.model.Telemetry;
import com.adeo.icetrack.infrastructure.sensor.SensorZoneMapping;
import com.adeo.icetrack.web.dto.TelemetryRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/sensors")
public class TelemetryController {

    private final TelemetryQueue telemetryQueue;
    private final SensorZoneMapping sensorZoneMapping;

    public TelemetryController(TelemetryQueue telemetryQueue, SensorZoneMapping sensorZoneMapping) {
        this.telemetryQueue = telemetryQueue;
        this.sensorZoneMapping = sensorZoneMapping;
    }

    @PostMapping("/{id}/telemetry")
    public ResponseEntity<Void> ingest(
            @PathVariable String id,
            @Valid @RequestBody TelemetryRequest request) {

        String zoneId = sensorZoneMapping.getZoneId(id);
        Telemetry telemetry = new Telemetry(id, zoneId, request.temp(), request.humidity(), Instant.now());
        telemetryQueue.enqueue(telemetry);

        return ResponseEntity.accepted().build();
    }
}
