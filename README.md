# IceTrack Reactive Core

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
make start          # start the backend API
make front          # start the Vue dashboard (port 5173)
make front-install  # npm install in frontend/
make test           # run backend tests
make front-test     # run frontend tests (Vitest)
make front-coverage # frontend test coverage report
make build          # compile backend to JAR (skip tests)
make front-build    # build frontend for production
make clean          # clean target/
make reset          # reset all zones and incidents (requires running app)
```

> **Java 21+ required.** If your default JDK is older, set `JAVA_HOME` once in the `Makefile`:
> ```makefile
> JAVA_HOME := /path/to/java21
> ```

The API starts on **http://localhost:8080**.  
Dashboard Vue 3 : `make front` then open **http://localhost:5173**.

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

### Dashboard (Vue 3)

Frontend in `frontend/` — **Vue 3**, **TypeScript**, **Vite**, **Pinia**, **Tailwind CSS**, **Chart.js**.

| Command | Description |
|---------|-------------|
| `make front` | Dev server (http://localhost:5173) |
| `make front-install` | `npm install` in frontend |
| `make front-test` | Run Vitest |
| `make front-build` | Production build |
| `make front-coverage` | Test coverage report |

**Features:**

- **Stats bar** — Total zones, critical count, locked count, SSE connection status
- **Temperature History** — Bar chart of last 20 readings for **all zones** (A, B, C) with distinct colors (cyan, green, amber)
- **System Status** — Donut chart (healthy / warning / critical)
- **Zone grid** — Cards per zone with sparkline, last temperature, status badge (HEALTHY / WARNING / CRITICAL), lock indicator
- **Recent Alerts & Actions** — Table with timestamp, zone, event, value, status (Triggered / System / Resolved); clear button
- **Sidebar** — Dashboard (scroll to zone grid), Zones (All + list by zone), Alerts (scroll to alerts table), **History** (scroll to Temperature History chart). No System section. Mobile: overlay + close button (SVG)
- **Simulator drawer** — Mode: Zone / Sensor / Telemetry; zone & sensor selects; temperature & humidity sliders; Send, Alert, Reset zone, Hard Reset; log of last requests. Close button is an inline SVG for consistent visibility

**Structure:**

```
frontend/src
├── components/
│   ├── alerts/     # AlertsTable
│   ├── charts/     # TemperatureHistoryChart, SystemStatusDonut
│   ├── common/     # ConnectionBadge, StatusBadge
│   ├── layout/     # AppHeader, AppSidebar
│   ├── simulator/  # SimulatorDrawer
│   └── zones/      # ZoneGrid, ZoneCard, ZoneSparkline
├── composables/    # useZoneStatus
├── services/       # api.service, sse.service
├── stores/         # zones.store, alerts.store, simulator.store
├── types/          # zone.types
├── views/          # DashboardView
├── App.vue, main.ts
└── router/
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/sensors/{id}/telemetry` | Ingest a telemetry reading — returns `202` immediately |
| `GET` | `/zones` | List all known zones with current health status |
| `GET` | `/zones/{zoneId}/health` | Get health status for a specific zone |
| `GET` | `/zones/stream` | SSE stream of real-time zone updates |
| `DELETE` | `/zones/reset` | Reset all zones and incidents — notifies all SSE clients |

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

## Recent improvements (IceTrack dashboard)

- **Temperature History** — Chart displays all zones (no longer limited to 2); third zone uses amber; colors cycle for more zones
- **Sidebar** — "History" link scrolls to the Temperature History chart (id `#temperature-history`); "System" block (Sensors, Settings) removed
- **Simulator drawer** — Close button replaced Font Awesome with inline SVG + `currentColor` so it stays visible on dark background
- **Sidebar close (mobile)** — Close button uses SVG and explicit background for visibility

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
- **Frontend deployment** — serve Vue build from Spring Boot static or a separate CDN (Vite + Vue 3 + TypeScript already in place).

---

---

# IceTrack Reactive Core — Version française

Backend réactif orienté événements pour la surveillance d'un entrepôt frigorifique.

**Stack :** Spring Boot 3.2 · Java 21 · Virtual Threads · Pattern Observer · SSE · Vue 3

---

## Lancer le projet

### Prérequis

| Outil | Version |
|---|---|
| Java | 21+ |
| Maven | 3.9+ |
| make | toute version |

### Commandes

```bash
make start          # démarre l'API backend
make front          # démarre le dashboard Vue (port 5173)
make front-install  # npm install dans frontend/
make test           # tests backend
make front-test     # tests frontend (Vitest)
make front-coverage # couverture des tests frontend
make build          # compile le backend en JAR (sans tests)
make front-build    # build frontend pour la production
make clean          # supprime target/
make reset          # remet toutes les zones et incidents à zéro (API en cours d'exécution)
```

> **Java 21+ requis.** Si votre JDK par défaut est plus ancien, définissez `JAVA_HOME` une seule fois dans le `Makefile` :
> ```makefile
> JAVA_HOME := /chemin/vers/java21
> ```

L'API démarre sur **http://localhost:8080**.  
Dashboard Vue 3 : `make front` puis ouvrir **http://localhost:5173**.

---

## Scénario complet (curl)

Envoyer **3 relevés consécutifs au-dessus de 4°C** sur `sensor-001` (mappé sur `zone-A`) :

```bash
curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" -d '{"temp": 5.2, "humidity": 80}'

curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" -d '{"temp": 5.8, "humidity": 82}'

curl -s -X POST http://localhost:8080/sensors/sensor-001/telemetry \
  -H "Content-Type: application/json" -d '{"temp": 6.1, "humidity": 85}'
```

Résultat attendu sur le dashboard : `zone-A` passe en **CRITICAL** et **verrouillée**.

Vérification via l'API :

```bash
curl -s http://localhost:8080/zones/zone-A/health
# → {"zoneId":"zone-A","status":"CRITICAL","locked":true}
```

---

## Architecture

### Structure des couches

```
reactive.event.core
├── domain          # Java pur — aucune dépendance framework
│   ├── event       # DomainEvent (sealed), TelemetryReceivedEvent, CriticalTemperatureDetectedEvent
│   ├── model       # Telemetry, ZoneState, Incident, HealthStatus
│   └── repository  # ZoneStateRepository, IncidentRepository (interfaces)
│
├── application     # Logique métier et orchestration
│   ├── eventbus    # EventBus, EventHandler
│   ├── processor   # TelemetryProcessor
│   ├── queue       # TelemetryQueue, TelemetryDispatcher
│   ├── observer    # QualityObserver, InventoryObserver
│   └── dashboard   # DashboardNotifier (diffusion SSE)
│
├── infrastructure  # Implémentations en mémoire
│   ├── repository  # InMemoryZoneStateRepository, InMemoryIncidentRepository
│   └── sensor      # SensorZoneMapping
│
└── web             # Couche HTTP
    ├── controller  # TelemetryController, ZoneHealthController, ZoneStreamController
    └── dto         # TelemetryRequest, ZoneHealthResponse
```

### Découplage strict

Le endpoint d'ingestion (`TelemetryController`) ne dépend que de `TelemetryQueue`.  
Il n'a **aucune connaissance** des modules Qualité, Inventaire ou Dashboard.  
Toute communication inter-modules passe exclusivement par l'`EventBus`.

Ajouter un nouvel observateur (ex. `MaintenanceObserver`) ne nécessite **aucune modification** du code existant.

### Événements scellés (Java 21)

```java
public sealed interface DomainEvent
    permits TelemetryReceivedEvent, CriticalTemperatureDetectedEvent {}
```

L'interface scellée permet le pattern matching exhaustif dans tout consommateur :

```java
switch (event) {
    case TelemetryReceivedEvent e          -> ...
    case CriticalTemperatureDetectedEvent e -> ...
}
```

---

## Stratégie de concurrence

### Virtual Threads

| Point | Usage |
|---|---|
| Tomcat | `spring.threads.virtual.enabled: true` — chaque requête HTTP s'exécute sur un virtual thread |
| `TelemetryDispatcher` | Un seul virtual thread consomme la boucle `LinkedBlockingQueue` |
| `EventBus` | Chaque observateur est dispatché sur son propre `Thread.ofVirtual()` — concurrent et isolé |

### Thread-safety

- `TelemetryQueue` → `LinkedBlockingQueue` — thread-safe par contrat
- `InMemoryZoneStateRepository` → `ConcurrentHashMap` avec `computeIfAbsent` — une seule instance garantie par zone
- `TelemetryProcessor` → `synchronized(state)` — évite les race conditions sur le compteur consécutif quand plusieurs capteurs partagent une zone
- `InMemoryIncidentRepository` → `CopyOnWriteArrayList` — lectures sans verrou
- Listes de handlers `EventBus` → `CopyOnWriteArrayList` — subscribe/publish concurrents sécurisés

### Isolation des observateurs

Si un observateur lève une exception, l'`EventBus` la capture, la journalise, et continue le dispatch vers les autres. Un observateur en échec ne bloque jamais la chaîne.

---

## Flux des événements

```
POST /sensors/{id}/telemetry  (202 Accepted — immédiat)
        │
        ▼
  TelemetryQueue  (LinkedBlockingQueue)
        │
        ▼
  TelemetryDispatcher  (virtual thread, boucle bloquante)
        │
        ▼
  TelemetryProcessor
        ├── publie TelemetryReceivedEvent
        │         └── DashboardNotifier  (push SSE aux clients)
        │
        └── temp > 4°C pendant 3+ relevés consécutifs ?
                  └── publie CriticalTemperatureDetectedEvent
                              │
                  ┌───────────┼───────────────┐
                  ▼           ▼               ▼
          QualityObserver  InventoryObserver  DashboardNotifier
          (Incident créé)  (Zone verrouillée) (push SSE CRITICAL)
```

---

## Dashboard temps réel (SSE)

Le dashboard se connecte à `GET /zones/stream` qui retourne un flux `text/event-stream` persistant.

- À la connexion : le serveur envoie un **snapshot immédiat** de toutes les zones connues
- À chaque événement de télémétrie ou alerte critique : le serveur **pousse** un événement `zone-update`
- En cas de déconnexion : le client **se reconnecte automatiquement** après 3 secondes

```
event: zone-update
data: {"zoneId":"zone-A","status":"CRITICAL","locked":true}
```

### Dashboard (Vue 3)

Frontend dans `frontend/` — **Vue 3**, **TypeScript**, **Vite**, **Pinia**, **Tailwind CSS**, **Chart.js**.

| Commande | Description |
|----------|-------------|
| `make front` | Serveur de dev (http://localhost:5173) |
| `make front-install` | `npm install` dans frontend |
| `make front-test` | Lancer Vitest |
| `make front-build` | Build production |
| `make front-coverage` | Rapport de couverture des tests |

**Fonctionnalités :**

- **Barre de stats** — Nombre total de zones, zones critiques, zones verrouillées, état de la connexion SSE
- **Temperature History** — Graphique en barres des 20 derniers relevés pour **toutes les zones** (A, B, C) avec couleurs distinctes (cyan, vert, ambre)
- **System Status** — Donut (healthy / warning / critical)
- **Grille des zones** — Cartes par zone avec sparkline, dernière température, badge de statut (HEALTHY / WARNING / CRITICAL), indicateur de verrou
- **Alertes récentes** — Tableau avec horodatage, zone, événement, valeur, statut (Triggered / System / Resolved) ; bouton Clear
- **Sidebar** — Dashboard (scroll vers la grille), Zones (Toutes + liste par zone), Alerts (scroll vers le tableau), **History** (scroll vers le graphique Temperature History). Section System supprimée. Mobile : overlay + bouton fermer (SVG)
- **Tiroir Simulateur** — Mode Zone / Capteur / Télémétrie ; sélecteurs zone et capteur ; sliders température et humidité ; Envoyer, Alerte, Reset zone, Hard Reset ; log des dernières requêtes. Bouton fermer en SVG pour une visibilité fiable

**Structure :**

```
frontend/src
├── components/
│   ├── alerts/     # AlertsTable
│   ├── charts/     # TemperatureHistoryChart, SystemStatusDonut
│   ├── common/     # ConnectionBadge, StatusBadge
│   ├── layout/     # AppHeader, AppSidebar
│   ├── simulator/  # SimulatorDrawer
│   └── zones/      # ZoneGrid, ZoneCard, ZoneSparkline
├── composables/    # useZoneStatus
├── services/       # api.service, sse.service
├── stores/         # zones.store, alerts.store, simulator.store
├── types/          # zone.types
├── views/          # DashboardView
├── App.vue, main.ts
└── router/
```

---

## Référence API

| Méthode | Endpoint | Description |
|---|---|---|
| `POST` | `/sensors/{id}/telemetry` | Ingestion d'un relevé — retourne `202` immédiatement |
| `GET` | `/zones` | Liste toutes les zones connues avec leur état de santé |
| `GET` | `/zones/{zoneId}/health` | État de santé d'une zone spécifique |
| `GET` | `/zones/stream` | Flux SSE des mises à jour en temps réel |
| `DELETE` | `/zones/reset` | Remet toutes les zones et incidents à zéro — notifie tous les clients SSE |

### Correspondance Capteur → Zone

| Capteur | Zone |
|---|---|
| sensor-001, sensor-002 | zone-A |
| sensor-003, sensor-004 | zone-B |
| sensor-005 | zone-C |
| (inconnu) | zone-default |

---

## Couverture des tests

```bash
make test
```

| Classe | Scénario |
|---|---|
| `TelemetryProcessorTest` | Incident créé après 3 relevés consécutifs > 4°C |
| `TelemetryProcessorTest` | Aucun incident si un relevé normal remet le compteur à zéro |
| `TelemetryProcessorTest` | Le compteur consécutif se remet bien à 0 |
| `EventBusResilienceTest` | Les autres observateurs s'exécutent quand l'un lève une exception |
| `EventBusResilienceTest` | Tous les observateurs s'exécutent même si plusieurs lèvent une exception |

---

## Améliorations récentes (dashboard IceTrack)

- **Temperature History** — Le graphique affiche toutes les zones (plus limité à 2) ; troisième zone en ambre ; couleurs cyclées au-delà
- **Sidebar** — Le lien « History » scroll vers le graphique Temperature History (id `#temperature-history`) ; bloc « System » (Sensors, Settings) retiré
- **Tiroir Simulateur** — Bouton fermer : Font Awesome remplacé par un SVG inline + `currentColor` pour rester visible sur fond sombre
- **Fermeture sidebar (mobile)** — Bouton fermer en SVG avec fond explicite pour la visibilité

---

## Dette Technique

*Ce que j'aurais implémenté avec plus de temps :*

### Court terme (avant production)

- **Déduplication des alertes** — `CriticalTemperatureDetectedEvent` se déclenche à chaque relevé une fois le seuil dépassé (compteur ≥ 3), pas uniquement à la première transition. Un `ZoneAlertDeduplicator` supprimerait les événements et incidents redondants.
- **Déverrouillage de zone / résolution d'incident** — aucun endpoint n'existe pour remettre une zone en `HEALTHY` après intervention d'un opérateur.
- **Validation des données** — `temp` et `humidity` n'ont pas de validation de plage (`-50 < temp < 100`, `0 ≤ humidity ≤ 100`).
- **Gestion des erreurs** — pas de `@ControllerAdvice` avec réponses RFC 9457 Problem Detail.

### Moyen terme

- **Persistance en base** — remplacer les repositories en mémoire par PostgreSQL + Spring Data JPA. Tout l'état est actuellement perdu au redémarrage.
- **Traitement par zone** — le `TelemetryDispatcher` unique traite toutes les zones séquentiellement. Les scénarios à fort volume nécessitent une queue partitionnée (un dispatcher par zone) pour éviter le blocage en tête de file.
- **Broker de messages** — remplacer l'`EventBus` in-process par Kafka ou RabbitMQ pour la durabilité, le replay et la scalabilité horizontale. Les événements sont actuellement perdus en cas de crash.
- **Documentation OpenAPI** — Springdoc pour une documentation API auto-générée.
- **Spring Actuator** — health checks, métriques et sondes de disponibilité pour le déploiement en production.

### Long terme

- **Authentification** — l'API est entièrement ouverte. Une authentification JWT ou par clé API est requise en production.
- **Traçabilité distribuée** — propagation d'un `correlationId` de l'ingestion jusqu'à chaque réaction d'observateur pour une observabilité bout en bout.
- **Escalade des alertes** — après verrouillage d'une zone, déclencher une chaîne de notification (SMS, email, PagerDuty) via un `EscalationObserver` dédié.
- **Déploiement frontend** — servir le build Vue depuis Spring Boot (statiques) ou un CDN séparé (Vite + Vue 3 + TypeScript déjà en place).
