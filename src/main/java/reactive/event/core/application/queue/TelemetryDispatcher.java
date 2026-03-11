package reactive.event.core.application.queue;

import reactive.event.core.application.processor.TelemetryProcessor;
import reactive.event.core.domain.model.Telemetry;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class TelemetryDispatcher {

    private static final Logger log = LoggerFactory.getLogger(TelemetryDispatcher.class);

    private final TelemetryQueue queue;
    private final TelemetryProcessor processor;

    private volatile boolean running = true;
    private Thread dispatcherThread;

    public TelemetryDispatcher(TelemetryQueue queue, TelemetryProcessor processor) {
        this.queue = queue;
        this.processor = processor;
    }

    @PostConstruct
    public void start() {
        dispatcherThread = Thread.ofVirtual().name("telemetry-dispatcher").start(this::dispatchLoop);
        log.info("TelemetryDispatcher started.");
    }

    @PreDestroy
    public void stop() {
        running = false;
        if (dispatcherThread != null) {
            dispatcherThread.interrupt();
        }
        log.info("TelemetryDispatcher stopped.");
    }

    private void dispatchLoop() {
        while (running) {
            try {
                Telemetry telemetry = queue.take();
                processor.process(telemetry);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.info("TelemetryDispatcher interrupted, shutting down.");
                break;
            } catch (Exception e) {
                log.error("Unexpected error in dispatcher loop: {}", e.getMessage(), e);
            }
        }
    }
}
