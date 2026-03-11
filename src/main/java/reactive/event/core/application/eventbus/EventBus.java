package reactive.event.core.application.eventbus;

import reactive.event.core.domain.event.DomainEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
public class EventBus {

    private static final Logger log = LoggerFactory.getLogger(EventBus.class);

    private final Map<Class<?>, List<EventHandler<?>>> handlers = new ConcurrentHashMap<>();

    public <T extends DomainEvent> void subscribe(Class<T> eventType, EventHandler<T> handler) {
        handlers.computeIfAbsent(eventType, k -> new CopyOnWriteArrayList<>()).add(handler);
    }

    @SuppressWarnings("unchecked")
    public void publish(DomainEvent event) {
        List<EventHandler<?>> subscribers = handlers.getOrDefault(event.getClass(), List.of());
        for (EventHandler<?> handler : subscribers) {
            Thread.ofVirtual().start(() -> {
                try {
                    ((EventHandler<DomainEvent>) handler).handle(event);
                } catch (Exception e) {
                    log.error("Observer failed for event [{}]: {}", event.getClass().getSimpleName(), e.getMessage(), e);
                }
            });
        }
    }
}
