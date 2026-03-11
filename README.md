# reactive-event-core

Reactive event-driven backend for cold storage warehouse monitoring.

**Stack:** Spring Boot 3.2 · Java 21 · Virtual Threads · Observer Pattern · SSE · Vue 3

---

## How to Run

### Prerequisites

| Tool | Version |
|---|---|
| Java | 21+ |
| Maven | 3.9+ |
| make | any |

### Commands

```bash
make start    # start the application
make test     # run tests
make build    # compile to JAR (skip tests)
make clean    # clean target/
make reset    # reset all zones and incidents (requires running app)
```

> **Java 21+ required.** If your default JDK is older, set `JAVA_HOME` once in the `Makefile`:
> ```makefile
> JAVA_HOME := /path/to/java21
> ```

The API starts on **http://localhost:8080**.  
Open the live dashboard at **http://localhost:8080/dashboard.html**.

---

## Trigger the Full Scenario (curl)

Send **3 consecutive readings above 4°C** on `sensor-001` (mapped to `zone-A`):

```bash
curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" -d '{"temp": 5.2, "humidity": 80}'

curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" -d '{"temp": 5.8, "humidity": 82}'

curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" -d '{"temp": 6.1, "humidity": 85}'
```

Expected result on the dashboard: `zone-A` turns **CRITICAL** and **locked**.

Verify via API:

```bash
curl -s http://localhost:8080/zones/zone-A/health
# → {"zoneId":"zone-A","status":"CRITICAL","locked":true}
```

---

## Architecture

### Layer structure

```
reactive.event.core
├── domain          # Pure Java — zero framework dependency
│   ├── event       # DomainEvent (sealed), TelemetryReceivedEvent, CriticalTemperatureDetectedEvent
│   ├── model       # Telemetry, ZoneState, Incident, HealthStatus
│   └── repository  # ZoneStateRepository, IncidentRepository (interfaces)
│
├── application     # Business logic and orchestration
│   ├── eventbus    # EventBus, EventHandler
│   ├── processor   # TelemetryProcessor
│   ├── queue       # TelemetryQueue, TelemetryDispatcher
│   ├── observer    # QualityObserver, InventoryObserver
│   └── dashboard   # DashboardNotifier (SSE broadcast)
│
├── infrastructure  # In-memory implementations
│   ├── repository  # InMemoryZoneStateRepository, InMemoryIncidentRepository
│   └── sensor      # SensorZoneMapping
│
└── web             # HTTP layer
    ├── controller  # TelemetryController, ZoneHealthController, ZoneStreamController
    └── dto         # TelemetryRequest, ZoneHealthResponse
```

### Strict decoupling

The sensor ingestion endpoint (`TelemetryController`) depends only on `TelemetryQueue`.  
It has **zero knowledge** of the Quality, Inventory, or Dashboard modules.  
All cross-module communication goes exclusively through the `EventBus`.

Adding a new observer (e.g. `MaintenanceObserver`, `AlertingObserver`) requires **zero changes** to existing code.

### Sealed events (Java 21)

```java
public sealed interface DomainEvent
    permits TelemetryReceivedEvent, CriticalTemperatureDetectedEvent {}
```

The sealed interface enables exhaustive pattern matching in any consumer:

```java
switch (event) {
    case TelemetryReceivedEvent e         -> ...
    case CriticalTemperatureDetectedEvent e -> ...
}
```

---

## Concurrency Strategy

### Virtual Threads

| Point | Usage |
|---|---|
| Tomcat | `spring.threads.virtual.enabled: true` — every HTTP request runs on a virtual thread |
| `TelemetryDispatcher` | Single virtual thread consuming the `LinkedBlockingQueue` loop |
| `EventBus` | Each observer dispatched on its own `Thread.ofVirtual()` — concurrent, isolated |

### Thread-safety

- `TelemetryQueue` → `LinkedBlockingQueue` — thread-safe by contract
- `InMemoryZoneStateRepository` → `ConcurrentHashMap` with `computeIfAbsent` — single instance per zone guaranteed
- `TelemetryProcessor` → `synchronized(state)` — prevents race conditions on the consecutive counter when multiple sensors share a zone
- `InMemoryIncidentRepository` → `CopyOnWriteArrayList` — lock-free reads
- `EventBus` handler lists → `CopyOnWriteArrayList` — safe concurrent subscribe/publish

### Observer isolation

If an observer throws an exception, the `EventBus` catches it, logs it, and continues dispatching to the remaining observers. One failing observer never blocks the chain.

---

## Event Flow

```
POST /sensors/{id}/telemetry  (202 Accepted — immediate)
        │
        ▼
  TelemetryQueue  (LinkedBlockingQueue)
        │
        ▼
  TelemetryDispatcher  (virtual thread, blocking loop)
        │
        ▼
  TelemetryProcessor
        ├── publishes TelemetryReceivedEvent
        │         └── DashboardNotifier  (SSE push to clients)
        │
        └── temp > 4°C for 3+ consecutive readings?
                  └── publishes CriticalTemperatureDetectedEvent
                              │
                  ┌───────────┼───────────────┐
                  ▼           ▼               ▼
          QualityObserver  InventoryObserver  DashboardNotifier
          (Incident saved) (Zone locked)      (SSE push CRITICAL)
```

---

## Real-time Dashboard (SSE)

The dashboard connects to `GET /zones/stream` which returns a persistent `text/event-stream`.

- On connect: the server sends an **immediate snapshot** of all known zones
- On every telemetry event or critical alert: the server **pushes** a `zone-update` event
- On disconnect: the client **auto-reconnects** after 3 seconds

```
event: zone-update
data: {"zoneId":"zone-A","status":"CRITICAL","locked":true}
```

Frontend built with **Vue 3 Composition API** (CDN) and **Tailwind CSS** (CDN) — served as a static asset, no build step required.

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/sensors/{id}/telemetry` | Ingest a telemetry reading — returns `202` immediately |
| `GET` | `/zones` | List all known zones with current health status |
| `GET` | `/zones/{zoneId}/health` | Get health status for a specific zone |
| `GET` | `/zones/stream` | SSE stream of real-time zone updates |
| `DELETE` | `/zones/reset` | Reset all zones and incidents — notifies all SSE clients |
| `GET` | `/dashboard.html` | Live Vue 3 dashboard with built-in simulator |

### Sensor → Zone mapping

| Sensor | Zone |
|---|---|
| sensor-001, sensor-002 | zone-A |
| sensor-003, sensor-004 | zone-B |
| sensor-005 | zone-C |
| (unknown) | zone-default |

---

## Test Coverage

```bash
mvn test
```

| Class | Scenario |
|---|---|
| `TelemetryProcessorTest` | Incident created after 3 consecutive readings > 4°C |
| `TelemetryProcessorTest` | No incident triggered if a normal reading resets the counter |
| `TelemetryProcessorTest` | Consecutive counter correctly resets to 0 |
| `EventBusResilienceTest` | Other observers still execute when one throws |
| `EventBusResilienceTest` | All observers execute even when multiple throw |

---

## Technical Debt

*What I would implement with more time:*

### Immediate (before production)

- **Alert deduplication** — `CriticalTemperatureDetectedEvent` fires on every reading once the threshold is crossed (counter ≥ 3), not only on the initial transition. A `ZoneAlertDeduplicator` would suppress redundant events and incidents.
- **Zone unlock / incident resolution** — no endpoint exists to reset a zone back to `HEALTHY` after an operator intervention.
- **Input validation** — `temp` and `humidity` have no range validation (`-50 < temp < 100`, `0 ≤ humidity ≤ 100`).
- **Error handling** — no `@ControllerAdvice` with RFC 9457 Problem Detail responses.

### Medium term

- **Database persistence** — replace in-memory repositories with PostgreSQL + Spring Data JPA. All state is currently lost on restart.
- **Per-zone processing** — the single `TelemetryDispatcher` processes all zones sequentially. High-volume scenarios require a partitioned queue (one dispatcher per zone) to avoid head-of-line blocking.
- **Message broker** — replace the in-process `EventBus` with Kafka or RabbitMQ for durability, replay, and horizontal scaling. Events are currently lost on crash.
- **OpenAPI documentation** — Springdoc for auto-generated API docs.
- **Spring Actuator** — health checks, metrics, and readiness probes for production deployment.

### Long term

- **Authentication** — the API is fully open. JWT or API-key authentication required for production.
- **Distributed tracing** — propagate a `correlationId` from ingestion to every observer reaction for end-to-end observability.
- **Alert escalation** — after zone lock, trigger a notification chain (SMS, email, PagerDuty) via a dedicated `EscalationObserver`.
- **Vue 3 frontend build** — migrate from CDN to a proper Vite + Vue 3 project with TypeScript for maintainability at scale.
