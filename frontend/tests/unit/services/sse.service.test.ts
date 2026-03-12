import { createSseService } from '@/services/sse.service'
import type { ZoneHealth } from '@/types/zone.types'

class MockEventSource {
  static instances: MockEventSource[] = []
  url: string
  listeners: Record<string, ((e: MessageEvent) => void)[]> = {}
  onerror: (() => void) | null = null
  onopen: (() => void) | null = null

  constructor(url: string) {
    this.url = url
    MockEventSource.instances.push(this)
  }

  addEventListener(type: string, listener: (e: MessageEvent) => void): void {
    this.listeners[type] = [...(this.listeners[type] ?? []), listener]
  }

  emit(type: string, data: unknown): void {
    const evt = { data: JSON.stringify(data) } as MessageEvent
    this.listeners[type]?.forEach(l => l(evt))
  }

  close = vi.fn()
}

vi.stubGlobal('EventSource', MockEventSource)

describe('given the sse service', () => {
  beforeEach(() => {
    MockEventSource.instances = []
    vi.useFakeTimers()
    vi.clearAllTimers()
  })

  describe('when connect is called', () => {
    test('then an EventSource is created and the connection handler is notified', () => {
      const service = createSseService()
      const onConnection = vi.fn()
      service.onConnectionChange(onConnection)

      service.connect()
      MockEventSource.instances[0].onopen?.()

      expect(MockEventSource.instances).toHaveLength(1)
      expect(onConnection).toHaveBeenCalledWith(true)
    })

    test('then a second call does not create a duplicate connection', () => {
      const service = createSseService()

      service.connect()
      service.connect()

      expect(MockEventSource.instances).toHaveLength(1)
    })
  })

  describe('when a zone-update event is received', () => {
    test('then the zone update handler is invoked with the parsed payload', () => {
      const service = createSseService()
      const handler = vi.fn()
      service.onZoneUpdate(handler)
      service.connect()
      const zone: ZoneHealth = { zoneId: 'zone-a', status: 'CRITICAL', locked: true }

      MockEventSource.instances[0].emit('zone-update', zone)

      expect(handler).toHaveBeenCalledWith(zone)
    })
  })

  describe('when a reset event is received', () => {
    test('then the reset handler is invoked', () => {
      const service = createSseService()
      const handler = vi.fn()
      service.onReset(handler)
      service.connect()

      MockEventSource.instances[0].emit('reset', {})

      expect(handler).toHaveBeenCalledOnce()
    })
  })

  describe('when the EventSource emits an error', () => {
    test('then the connection handler is notified as disconnected', () => {
      const service = createSseService()
      const onConnection = vi.fn()
      service.onConnectionChange(onConnection)
      service.connect()

      MockEventSource.instances[0].onerror?.()

      expect(onConnection).toHaveBeenCalledWith(false)
    })

    test('then a reconnection is scheduled after the delay', () => {
      const service = createSseService()
      service.connect()
      MockEventSource.instances[0].onerror?.()

      vi.advanceTimersByTime(3000)

      expect(MockEventSource.instances).toHaveLength(2)
    })
  })

  describe('when disconnect is called', () => {
    test('then the EventSource is closed and the connection handler notified', () => {
      const service = createSseService()
      const onConnection = vi.fn()
      service.onConnectionChange(onConnection)
      service.connect()

      service.disconnect()

      expect(MockEventSource.instances[0].close).toHaveBeenCalledOnce()
      expect(onConnection).toHaveBeenCalledWith(false)
    })

    test('then any pending reconnect timer is cancelled', () => {
      const service = createSseService()
      service.connect()
      MockEventSource.instances[0].onerror?.()

      service.disconnect()
      vi.advanceTimersByTime(5000)

      expect(MockEventSource.instances).toHaveLength(1)
    })
  })
})
