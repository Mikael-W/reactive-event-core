package reactive.event.core.web.controller;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactive.event.core.application.dashboard.DashboardNotifier;

import java.util.UUID;

@RestController
@RequestMapping("/zones")
public class ZoneStreamController {

    private final DashboardNotifier dashboardNotifier;

    public ZoneStreamController(DashboardNotifier dashboardNotifier) {
        this.dashboardNotifier = dashboardNotifier;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestParam(required = false) String clientId) {
        String id = clientId != null ? clientId : UUID.randomUUID().toString();
        return dashboardNotifier.createEmitter(id);
    }
}
