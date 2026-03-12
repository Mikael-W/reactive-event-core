import { setActivePinia, createPinia } from 'pinia'
import { useZonesStore } from '@/stores/zones.store'
import * as apiServiceModule from '@/services/api.service'
import * as sseServiceModule from '@/services/sse.service'
import type { ZoneHealth } from '@/types/zone.types'

vi.mock('@/services/api.service', () => ({
  apiService: {
    fetchZones: vi.fn(),
    fetchZoneHealth: vi.fn(),
    sendTelemetry: vi.fn(),
    resetAll: vi.fn(),
  },
}))

vi.mock('@/services/sse.service', () => ({
  sseService: {
    connect: vi.fn(),
    disconnect: vi.fn(),
    onZoneUpdate: vi.fn(),
    onReset: vi.fn(),
    onConnectionChange: vi.fn(),
  },
}))

const mockApi = apiServiceModule.apiService as unknown as Record<string, ReturnType<typeof vi.fn>>
const mockSse = sseServiceModule.sseService as unknown as Record<string, ReturnType<typeof vi.fn>>

const zoneA: ZoneHealth = { zoneId: 'zone-a', status: 'HEALTHY', locked: false }
const zoneB: ZoneHealth = { zoneId: 'zone-b', status: 'CRITICAL', locked: true }

describe('given a zones store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when fetchZones succeeds', () => {
    test('then zones are populated', async () => {
      mockApi.fetchZones.mockResolvedValue([zoneA, zoneB])
      const store = useZonesStore()

      await store.fetchZones()

      expect(store.zoneList).toHaveLength(2)
      expect(store.zoneList[0].zoneId).toBe('zone-a')
    })

    test('then loading is false after completion', async () => {
      mockApi.fetchZones.mockResolvedValue([zoneA])
      const store = useZonesStore()

      await store.fetchZones()

      expect(store.loading).toBe(false)
    })
  })

  describe('when fetchZones fails', () => {
    test('then error message is stored and loading is false', async () => {
      mockApi.fetchZones.mockRejectedValue(new Error('Network error'))
      const store = useZonesStore()

      await store.fetchZones()

      expect(store.error).toBe('Network error')
      expect(store.loading).toBe(false)
    })
  })

  describe('when criticalCount is read', () => {
    test('then only CRITICAL zones are counted', async () => {
      mockApi.fetchZones.mockResolvedValue([zoneA, zoneB])
      const store = useZonesStore()
      await store.fetchZones()

      expect(store.criticalCount).toBe(1)
    })
  })

  describe('when lockedCount is read', () => {
    test('then only locked zones are counted', async () => {
      mockApi.fetchZones.mockResolvedValue([zoneA, zoneB])
      const store = useZonesStore()
      await store.fetchZones()

      expect(store.lockedCount).toBe(1)
    })
  })

  describe('when totalZones is read', () => {
    test('then all zones are counted', async () => {
      mockApi.fetchZones.mockResolvedValue([zoneA, zoneB])
      const store = useZonesStore()
      await store.fetchZones()

      expect(store.totalZones).toBe(2)
    })
  })

  describe('when applyZoneUpdate is called on an existing zone', () => {
    test('then the zone state is replaced', () => {
      const store = useZonesStore()
      store.applyZoneUpdate(zoneA)
      const updated: ZoneHealth = { ...zoneA, status: 'CRITICAL', locked: true }

      store.applyZoneUpdate(updated)

      expect(store.zones.get('zone-a')?.status).toBe('CRITICAL')
      expect(store.zones.get('zone-a')?.locked).toBe(true)
    })
  })

  describe('when applyZoneUpdate is called for an unknown zone', () => {
    test('then a new zone is added', () => {
      const store = useZonesStore()

      store.applyZoneUpdate(zoneA)

      expect(store.zoneList).toHaveLength(1)
    })
  })

  describe('when appendTempReading is called', () => {
    test('then the reading is added to zone history', () => {
      const store = useZonesStore()

      store.appendTempReading('zone-a', -18.5)

      expect(store.tempHistory.get('zone-a')).toHaveLength(1)
      expect(store.tempHistory.get('zone-a')![0].value).toBe(-18.5)
    })

    test('then history is capped at 20 readings', () => {
      const store = useZonesStore()

      for (let i = 0; i < 25; i++) store.appendTempReading('zone-a', i)

      expect(store.tempHistory.get('zone-a')!.length).toBeLessThanOrEqual(20)
    })
  })

  describe('when clearAll is called', () => {
    test('then zones and history are emptied', async () => {
      mockApi.fetchZones.mockResolvedValue([zoneA])
      const store = useZonesStore()
      await store.fetchZones()
      store.appendTempReading('zone-a', -18)

      store.clearAll()

      expect(store.zoneList).toHaveLength(0)
      expect(store.tempHistory.size).toBe(0)
    })
  })

  describe('when initSse is called', () => {
    test('then SSE handlers are registered and connection is started', () => {
      const store = useZonesStore()

      store.initSse()

      expect(mockSse.onConnectionChange).toHaveBeenCalledOnce()
      expect(mockSse.onZoneUpdate).toHaveBeenCalledOnce()
      expect(mockSse.onReset).toHaveBeenCalledOnce()
      expect(mockSse.connect).toHaveBeenCalledOnce()
    })

    test('then sseConnected reflects the connection state', () => {
      let capturedHandler: ((c: boolean) => void) | null = null
      mockSse.onConnectionChange.mockImplementation((h: (c: boolean) => void) => { capturedHandler = h })
      const store = useZonesStore()
      store.initSse()

      capturedHandler!(true)

      expect(store.sseConnected).toBe(true)
    })

    test('then incoming zone updates are applied', () => {
      let capturedHandler: ((z: ZoneHealth) => void) | null = null
      mockSse.onZoneUpdate.mockImplementation((h: (z: ZoneHealth) => void) => { capturedHandler = h })
      const store = useZonesStore()
      store.initSse()

      capturedHandler!(zoneA)

      expect(store.zones.get('zone-a')).toEqual(zoneA)
    })

    test('then a reset event clears all state', () => {
      let capturedHandler: (() => void) | null = null
      mockSse.onReset.mockImplementation((h: () => void) => { capturedHandler = h })
      const store = useZonesStore()
      store.applyZoneUpdate(zoneA)
      store.initSse()

      capturedHandler!()

      expect(store.zoneList).toHaveLength(0)
    })
  })

  describe('when teardownSse is called', () => {
    test('then the SSE connection is closed', () => {
      const store = useZonesStore()

      store.teardownSse()

      expect(mockSse.disconnect).toHaveBeenCalledOnce()
    })
  })
})
