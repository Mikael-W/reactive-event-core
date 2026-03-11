package reactive.event.core.application.queue;

import reactive.event.core.domain.model.Telemetry;
import org.springframework.stereotype.Component;

import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;

@Component
public class TelemetryQueue {

    private final BlockingQueue<Telemetry> queue = new LinkedBlockingQueue<>();

    public void enqueue(Telemetry telemetry) {
        queue.offer(telemetry);
    }

    public Telemetry take() throws InterruptedException {
        return queue.take();
    }
}
