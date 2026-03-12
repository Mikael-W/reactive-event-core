import type { ZoneHealth } from '@/types/zone.types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'
const RECONNECT_DELAY_MS = 3000

type ZoneUpdateHandler = (zone: ZoneHealth) => void
type ResetHandler = () => void
type ConnectionHandler = (connected: boolean) => void

export type SseService = {
  connect(): void
  disconnect(): void
  onZoneUpdate(handler: ZoneUpdateHandler): void
  onReset(handler: ResetHandler): void
  onConnectionChange(handler: ConnectionHandler): void
}

export function createSseService(): SseService {
  let source: EventSource | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null

  const zoneUpdateHandlers: ZoneUpdateHandler[] = []
  const resetHandlers: ResetHandler[] = []
  const connectionHandlers: ConnectionHandler[] = []

  function notifyConnection(connected: boolean): void {
    connectionHandlers.forEach(h => h(connected))
  }

  function connect(): void {
    if (source) return

    source = new EventSource(`${BASE_URL}/zones/stream`)

    source.addEventListener('zone-update', (event: MessageEvent) => {
      const zone = JSON.parse(event.data) as ZoneHealth
      zoneUpdateHandlers.forEach(h => h(zone))
    })

    source.addEventListener('reset', () => {
      resetHandlers.forEach(h => h())
    })

    source.onopen = () => notifyConnection(true)

    source.onerror = () => {
      notifyConnection(false)
      source?.close()
      source = null
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS)
    }
  }

  function disconnect(): void {
    if (reconnectTimer) clearTimeout(reconnectTimer)
    source?.close()
    source = null
    notifyConnection(false)
  }

  return {
    connect,
    disconnect,
    onZoneUpdate: (h) => zoneUpdateHandlers.push(h),
    onReset: (h) => resetHandlers.push(h),
    onConnectionChange: (h) => connectionHandlers.push(h),
  }
}

export const sseService = createSseService()
