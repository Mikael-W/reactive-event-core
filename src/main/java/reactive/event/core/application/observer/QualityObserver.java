package reactive.event.core.application.observer;

import reactive.event.core.application.eventbus.EventBus;
import reactive.event.core.domain.event.CriticalTemperatureDetectedEvent;
import reactive.event.core.domain.model.Incident;
import reactive.event.core.domain.repository.IncidentRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class QualityObserver {

    private static final Logger log = LoggerFactory.getLogger(QualityObserver.class);

    private final EventBus eventBus;
    private final IncidentRepository incidentRepository;

    public QualityObserver(EventBus eventBus, IncidentRepository incidentRepository) {
        this.eventBus = eventBus;
        this.incidentRepository = incidentRepository;
    }

    @PostConstruct
    public void register() {
        eventBus.subscribe(CriticalTemperatureDetectedEvent.class, this::onCriticalTemperature);
    }

    private void onCriticalTemperature(CriticalTemperatureDetectedEvent event) {
        log.warn("Quality alert — critical temperature detected in zone [{}]: {}°C", event.zoneId(), event.temperature());
        incidentRepository.save(Incident.create(event.zoneId(), event.temperature()));
    }
}
