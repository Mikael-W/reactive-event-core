package reactive.event.core.web.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactive.event.core.application.dashboard.DashboardNotifier;
import reactive.event.core.domain.model.ZoneState;
import reactive.event.core.domain.repository.IncidentRepository;
import reactive.event.core.domain.repository.ZoneStateRepository;
import reactive.event.core.web.dto.ZoneHealthResponse;

import java.util.List;

@RestController
@RequestMapping("/zones")
public class ZoneHealthController {

    private final ZoneStateRepository zoneStateRepository;
    private final IncidentRepository incidentRepository;
    private final DashboardNotifier dashboardNotifier;

    public ZoneHealthController(
            ZoneStateRepository zoneStateRepository,
            IncidentRepository incidentRepository,
            DashboardNotifier dashboardNotifier) {
        this.zoneStateRepository = zoneStateRepository;
        this.incidentRepository = incidentRepository;
        this.dashboardNotifier = dashboardNotifier;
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

    @DeleteMapping("/reset")
    public ResponseEntity<Void> reset() {
        zoneStateRepository.reset();
        incidentRepository.reset();
        dashboardNotifier.broadcastReset();
        return ResponseEntity.noContent().build();
    }

    private ZoneHealthResponse toResponse(ZoneState state) {
        return new ZoneHealthResponse(state.getZoneId(), state.getHealthStatus().name(), state.isLocked());
    }
}
