import { setActivePinia, createPinia } from 'pinia'
import { useSimulatorStore } from '@/stores/simulator.store'
import * as apiServiceModule from '@/services/api.service'

vi.mock('@/services/api.service', () => ({
  apiService: {
    sendTelemetry: vi.fn(),
    resetAll: vi.fn(),
  },
}))

const mockApi = apiServiceModule.apiService as unknown as Record<string, ReturnType<typeof vi.fn>>

describe('given a simulator store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when toggle is called on a closed drawer', () => {
    test('then the drawer opens', () => {
      const store = useSimulatorStore()

      store.toggle()

      expect(store.isOpen).toBe(true)
    })
  })

  describe('when toggle is called on an open drawer', () => {
    test('then the drawer closes', () => {
      const store = useSimulatorStore()
      store.toggle()

      store.toggle()

      expect(store.isOpen).toBe(false)
    })
  })

  describe('when selectZone is called', () => {
    test('then selectedZone is updated and the first sensor is preselected', () => {
      const store = useSimulatorStore()

      store.selectZone('zone-B')

      expect(store.selectedZone).toBe('zone-B')
      expect(store.selectedSensor).toBe('sensor-003')
    })
  })

  describe('when sensorsForZone is called with a known zone', () => {
    test('then the sensor list is returned', () => {
      const store = useSimulatorStore()

      const sensors = store.sensorsForZone('zone-A')

      expect(sensors).toEqual(['sensor-001', 'sensor-002'])
    })
  })

  describe('when sensorsForZone is called with an unknown zone', () => {
    test('then an empty array is returned', () => {
      const store = useSimulatorStore()

      const sensors = store.sensorsForZone('zone-unknown')

      expect(sensors).toEqual([])
    })
  })

  describe('when sendOnce succeeds', () => {
    test('then sendTelemetry is called and a success log is appended', async () => {
      mockApi.sendTelemetry.mockResolvedValue(undefined)
      const store = useSimulatorStore()

      await store.sendOnce()

      expect(mockApi.sendTelemetry).toHaveBeenCalledWith(
        store.selectedSensor,
        { temp: store.temperature, humidity: store.humidity },
      )
      expect(store.logs[0].ok).toBe(true)
    })
  })

  describe('when sendOnce fails', () => {
    test('then an error log is appended with httpStatus 0', async () => {
      mockApi.sendTelemetry.mockRejectedValue(new Error('timeout'))
      const store = useSimulatorStore()

      await store.sendOnce()

      expect(store.logs[0].ok).toBe(false)
      expect(store.logs[0].httpStatus).toBe(0)
    })
  })

  describe('when triggerAlert is called', () => {
    test('then 3 above-threshold readings are sent', async () => {
      mockApi.sendTelemetry.mockResolvedValue(undefined)
      const store = useSimulatorStore()

      await store.triggerAlert()

      expect(mockApi.sendTelemetry).toHaveBeenCalledTimes(3)
      const temps: number[] = mockApi.sendTelemetry.mock.calls.map(
        (call: [string, { temp: number; humidity: number }]) => call[1].temp,
      )
      expect(temps.every((t: number) => t > 4)).toBe(true)
    })
  })

  describe('when resetZone is called', () => {
    test('then a below-threshold reading is sent', async () => {
      mockApi.sendTelemetry.mockResolvedValue(undefined)
      const store = useSimulatorStore()

      await store.resetZone()

      const [, payload] = mockApi.sendTelemetry.mock.calls[0] as [string, { temp: number }]
      expect(payload.temp).toBeLessThan(4)
    })
  })

  describe('when hardReset is called', () => {
    test('then resetAll is called and the log is cleared', async () => {
      mockApi.sendTelemetry.mockResolvedValue(undefined)
      mockApi.resetAll.mockResolvedValue(undefined)
      const store = useSimulatorStore()
      await store.sendOnce()

      await store.hardReset()

      expect(mockApi.resetAll).toHaveBeenCalledOnce()
      expect(store.logs).toHaveLength(0)
    })
  })

  describe('when more than 20 readings are sent', () => {
    test('then the log does not exceed 20 entries', async () => {
      mockApi.sendTelemetry.mockResolvedValue(undefined)
      const store = useSimulatorStore()

      for (let i = 0; i < 25; i++) await store.sendOnce()

      expect(store.logs.length).toBeLessThanOrEqual(20)
    })
  })

  describe('when setMode is called with sensor', () => {
    test('then mode is sensor and selectedSensor is the first of allSensors', () => {
      const store = useSimulatorStore()

      store.setMode('sensor')

      expect(store.mode).toBe('sensor')
      expect(store.selectedSensor).toBe('sensor-001')
    })
  })

  describe('when setMode is called with telemetry', () => {
    test('then mode is telemetry and customSensorId is cleared', () => {
      const store = useSimulatorStore()
      store.customSensorId = 'sensor-999'

      store.setMode('telemetry')

      expect(store.mode).toBe('telemetry')
      expect(store.customSensorId).toBe('')
    })
  })

  describe('when in telemetry mode with customSensorId and sendOnce is called', () => {
    test('then sendTelemetry is called with the custom sensor id', async () => {
      mockApi.sendTelemetry.mockResolvedValue(undefined)
      const store = useSimulatorStore()
      store.setMode('telemetry')
      store.customSensorId = 'sensor-custom'

      await store.sendOnce()

      expect(mockApi.sendTelemetry).toHaveBeenCalledWith(
        'sensor-custom',
        { temp: store.temperature, humidity: store.humidity },
      )
    })
  })

  describe('when selectSensor is called', () => {
    test('then selectedSensor is updated', () => {
      const store = useSimulatorStore()

      store.selectSensor('sensor-005')

      expect(store.selectedSensor).toBe('sensor-005')
    })
  })
})
