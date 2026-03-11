# IceTrack — Cold Storage Warehouse Monitoring

Reactive event-driven backend for monitoring cold storage sensor telemetry.  
Built with **Spring Boot 3**, **Java 21**, **Virtual Threads**, and the **Observer Pattern**.

---

## Architecture Overview

The project follows **Clean Architecture** split across four layers:

```
com.adeo.icetrack
├── domain          # Pure business model — no framework dependencies
├── application     # Use cases, event bus, observers, processing logic
├── infrastructure  # In-memory implementations of domain interfaces
└── web             # HTTP controllers and DTOs
```

### Key design decisions

**Strict module boundaries**  
The sensor ingestion module (`web/controller`) depends only on the `TelemetryQueue`.  
It has zero knowledge of logistics, quality, or inventory modules.  
Communication between systems happens exclusively through `EventBus`.

**Domain independence**  
Domain classes (`Telemetry`, `ZoneState`, `Incident`, `DomainEvent`) are plain Java records/classes with no Spring, no Jakarta, no persistence annotations.  
Repository contracts are interfaces defined in `domain.repository`.  
Implementations live in `infrastructure.repository`.

**Sealed interface for events**  
`DomainEvent` is a sealed interface with two permitted subtypes:  
- `TelemetryReceivedEvent` — emitted on every ingestion  
- `CriticalTemperatureDetectedEvent` — emitted when a zone crosses the threshold  

This allows exhaustive `switch` pattern matching (Java 21) in any consumer.

---

## Concurrency Strategy

### Virtual Threads (Java 21)
Three points of virtual thread usage:

1. **Tomcat request threads** — `spring.threads.virtual.enabled: true` configures Tomcat to use virtual threads for all HTTP request handling, ensuring the `POST /sensors/{id}/telemetry` controller never blocks a platform thread.

2. **TelemetryDispatcher** — a single virtual thread runs a blocking `queue.take()` loop, dequeuing and processing telemetry sequentially without occupying a platform thread.

3. **EventBus observers** — each observer is dispatched on its own virtual thread via `Thread.ofVirtual().start(...)`. Observers run concurrently and their failures are fully isolated.

### Thread-safety
- `TelemetryQueue` uses `LinkedBlockingQueue`, which is thread-safe by design.
- `InMemoryZoneStateRepository` uses `ConcurrentHashMap`. `computeIfAbsent` guarantees that a single `ZoneState` instance is created per zone.
- `TelemetryProcessor` synchronizes on the `ZoneState` instance to prevent race conditions on the consecutive counter when multiple sensors share a zone.
- `InMemoryIncidentRepository` uses `CopyOnWriteArrayList` for lock-free reads.
- `EventBus` handler lists use `CopyOnWriteArrayList` to support concurrent subscribe/publish.

---

## Event-Driven Design

```
POST /sensors/{id}/telemetry
        │
        ▼
  TelemetryQueue (LinkedBlockingQueue)
        │
        ▼
  TelemetryDispatcher (virtual thread)
        │
        ▼
  TelemetryProcessor
        │── publishes TelemetryReceivedEvent
        └── if consecutive > 3 ──► publishes CriticalTemperatureDetectedEvent
                                          │
                              ┌───────────┴───────────┐
                              ▼                       ▼
                     QualityObserver         InventoryObserver
                     (creates Incident)      (locks ZoneState)
```

The `EventBus` is the only coupling point between the sensor ingestion flow and the business reaction modules.  
Adding a new observer (e.g. `NotificationObserver`, `AuditObserver`) requires zero changes to existing code.

---

## API Reference

### Ingest telemetry

```
POST /sensors/{id}/telemetry
Content-Type: application/json

{
  "temp": 5.2,
  "humidity": 80
}
```

Returns `202 Accepted` immediately. Processing is asynchronous.

### List all zones

```
GET /zones
```

Returns the current state of all known zones.

```json
[
  {
    "zoneId": "zone-A",
    "status": "CRITICAL",
    "locked": true
  }
]
```

### Zone health

```
GET /zones/{zoneId}/health
```

Returns `200` with zone details, or `404` if the zone is unknown.

### Real-time zone stream (SSE)

```
GET /zones/stream
```

Opens a persistent `text/event-stream` connection. The server pushes a `zone-update` event each time a zone changes state (new telemetry received or critical alert triggered).

Event format:

```
event: zone-update
data: {"zoneId":"zone-A","status":"CRITICAL","locked":true}
```

Clients reconnect automatically on disconnect (3s backoff implemented in the dashboard).

### Live dashboard

```
GET http://localhost:8080/dashboard.html
```

Minimal HTML dashboard served as a static asset. Connects via SSE and renders zone cards in real time — no page refresh required.

---

## Running the Project

```bash
JAVA_HOME=$HOME/.sdkman/candidates/java/21.0.5-tem mvn clean spring-boot:run
```

Requirements: **Java 21+**, Maven 3.9+.

Then open the dashboard: **http://localhost:8080/dashboard.html**

### Example scenario

```bash
# Send 3 consecutive high-temperature readings for sensor-001 (mapped to zone-A)
curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" \
  -d '{"temp": 5.2, "humidity": 80}'

curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" \
  -d '{"temp": 5.8, "humidity": 82}'

curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" \
  -d '{"temp": 6.1, "humidity": 85}'

# Check zone health — should show CRITICAL and locked: true
curl -s http://localhost:8080/zones/zone-A/health
```

---

## Running Tests

```bash
./mvnw test
```

### Test coverage

| Test class | Scenario |
|---|---|
| `TelemetryProcessorTest` | Incident triggered after 3 consecutive readings > 4°C |
| `TelemetryProcessorTest` | Incident NOT triggered if a normal reading resets the counter |
| `TelemetryProcessorTest` | Counter correctly resets to 0 on normal reading |
| `EventBusResilienceTest` | Remaining observers execute when one throws an exception |
| `EventBusResilienceTest` | All observers execute even when multiple throw |

---

## Sensor → Zone Mapping

| Sensor ID | Zone ID |
|---|---|
| sensor-001 | zone-A |
| sensor-002 | zone-A |
| sensor-003 | zone-B |
| sensor-004 | zone-B |
| sensor-005 | zone-C |
| (unknown) | zone-default |

---

## MVP Limitations

- **In-memory only** — all state is lost on restart. No database persistence.
- **Single dispatcher thread** — telemetry is processed sequentially. Throughput is limited to the processing speed of one virtual thread loop. High-volume scenarios require per-zone dispatchers or a partitioned queue.
- **No deduplication** — the same sensor reading can be ingested multiple times.
- **No authentication** — the API is fully open.
- **Event bus is in-process** — if the application crashes mid-processing, events are lost. There is no retry, no dead-letter queue.
- **CriticalTemperatureDetectedEvent fires on every reading once threshold is crossed** (counter >= 3), not only on the initial transition. This can generate multiple incidents per alert window.
- **Sensor-to-zone mapping is hardcoded** — not configurable at runtime.

---

## Technical Debt & Improvements

### Short term
- Extract a `ZoneAlertPolicy` to encapsulate the threshold/consecutive-count logic, currently embedded in `TelemetryProcessor`.
- Add a `reset` or `unlock` endpoint for zones.
- Add `@ControllerAdvice` with proper RFC 9457 problem detail error responses.
- Validate `temp` and `humidity` ranges (e.g. `-50 < temp < 100`).

### Medium term
- Replace in-memory repositories with PostgreSQL + Spring Data JPA.
- Replace `InProcessEventBus` with a proper message broker (Kafka, RabbitMQ) for durability and horizontal scaling.
- Add OpenAPI / Swagger documentation.
- Add Spring Actuator health and metrics endpoints.
- Introduce a `ZoneAlertDeduplicator` to suppress redundant `CriticalTemperatureDetectedEvent` emissions.

### Long term
- **Dashboard streaming** — the `/zones` endpoint currently returns a snapshot. A production dashboard should use **Server-Sent Events (SSE)** (`text/event-stream`) or **WebSockets** to push real-time zone status updates. Spring's `SseEmitter` or reactive WebFlux `Flux` are natural fits.
- **Distributed tracing** — add a `correlationId` to each telemetry reading to trace it from ingestion through processing to observer reactions.
- **Alert escalation** — after a zone is locked, add a notification chain (SMS, webhook, email) triggered by a dedicated observer.
- **Per-zone partitioned processing** — replace the single dispatcher with a map of per-zone queues to achieve parallel zone processing without cross-zone interference.
