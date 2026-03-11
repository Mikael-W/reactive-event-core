package reactive.event.core.application.eventbus;

@FunctionalInterface
public interface EventHandler<T> {

    void handle(T event);
}
