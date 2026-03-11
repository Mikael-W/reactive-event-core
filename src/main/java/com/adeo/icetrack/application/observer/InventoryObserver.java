package com.adeo.icetrack.application.observer;

import com.adeo.icetrack.application.eventbus.EventBus;
import com.adeo.icetrack.domain.event.CriticalTemperatureDetectedEvent;
import com.adeo.icetrack.domain.model.ZoneState;
import com.adeo.icetrack.domain.repository.ZoneStateRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class InventoryObserver {

    private static final Logger log = LoggerFactory.getLogger(InventoryObserver.class);

    private final EventBus eventBus;
    private final ZoneStateRepository zoneStateRepository;

    public InventoryObserver(EventBus eventBus, ZoneStateRepository zoneStateRepository) {
        this.eventBus = eventBus;
        this.zoneStateRepository = zoneStateRepository;
    }

    @PostConstruct
    public void register() {
        eventBus.subscribe(CriticalTemperatureDetectedEvent.class, this::onCriticalTemperature);
    }

    private void onCriticalTemperature(CriticalTemperatureDetectedEvent event) {
        log.warn("Inventory alert — locking storage zone [{}]", event.zoneId());
        ZoneState state = zoneStateRepository.getOrCreate(event.zoneId());
        synchronized (state) {
            state.lock();
            zoneStateRepository.save(state);
        }
    }
}
