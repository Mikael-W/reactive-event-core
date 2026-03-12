import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { SimulatorLog } from '@/types/zone.types'
import { apiService } from '@/services/api.service'
import { useZonesStore } from '@/stores/zones.store'

export type SimulatorMode = 'zone' | 'sensor' | 'telemetry'

const ZONE_SENSORS: Record<string, string[]> = {
  'zone-A': ['sensor-001', 'sensor-002'],
  'zone-B': ['sensor-003', 'sensor-004'],
  'zone-C': ['sensor-005'],
}

const SENSOR_TO_ZONE: Record<string, string> = (() => {
  const out: Record<string, string> = {}
  Object.entries(ZONE_SENSORS).forEach(([zone, sensors]) =>
    sensors.forEach(s => { out[s] = zone })
  )
  return out
})()

const ALL_SENSORS = ['sensor-001', 'sensor-002', 'sensor-003', 'sensor-004', 'sensor-005']
const ZONES = ['zone-A', 'zone-B', 'zone-C']
const CRITICAL_TEMP = 5.5
const NORMAL_TEMP = -18.0

export const useSimulatorStore = defineStore('simulator', () => {
  const isOpen = ref(false)
  const mode = ref<SimulatorMode>('zone')
  const selectedZone = ref<string>('zone-A')
  const selectedSensor = ref<string>('sensor-001')
  const customSensorId = ref<string>('')
  const temperature = ref<number>(-18)
  const humidity = ref<number>(45)
  const logs = ref<SimulatorLog[]>([])
  const isSending = ref(false)

  const zones = computed(() => ZONES)
  const allSensors = computed(() => ALL_SENSORS)

  const sensorsForZone = (zoneId: string): string[] => ZONE_SENSORS[zoneId] ?? []

  const effectiveSensorId = computed(() => {
    if (mode.value === 'telemetry' && customSensorId.value.trim()) {
      return customSensorId.value.trim()
    }
    return selectedSensor.value
  })

  function toggle(): void {
    isOpen.value = !isOpen.value
  }

  function setMode(m: SimulatorMode): void {
    mode.value = m
    if (m === 'zone') {
      selectZone(selectedZone.value)
    } else if (m === 'sensor') {
      selectedSensor.value = ALL_SENSORS[0] ?? 'sensor-001'
    } else {
      customSensorId.value = ''
    }
  }

  function selectZone(zoneId: string): void {
    selectedZone.value = zoneId
    const sensors = sensorsForZone(zoneId)
    selectedSensor.value = sensors[0] ?? 'sensor-001'
  }

  function selectSensor(sensorId: string): void {
    selectedSensor.value = sensorId
  }

  function appendLog(log: SimulatorLog): void {
    logs.value = [log, ...logs.value].slice(0, 20)
  }

  async function send(sensorId: string, temp: number, hum: number): Promise<void> {
    isSending.value = true
    try {
      await apiService.sendTelemetry(sensorId, { temp, humidity: hum })
      appendLog({ timestamp: new Date().toLocaleTimeString(), sensorId, temp, humidity: hum, httpStatus: 202, ok: true })
      const zoneId = SENSOR_TO_ZONE[sensorId] ?? 'zone-default'
      useZonesStore().appendTempReading(zoneId, temp)
      useZonesStore().applyZoneUpdate({
        zoneId,
        status: temp > 4 ? 'WARNING' : 'HEALTHY',
        locked: false,
      })
    } catch {
      appendLog({ timestamp: new Date().toLocaleTimeString(), sensorId, temp, humidity: hum, httpStatus: 0, ok: false })
    } finally {
      isSending.value = false
    }
  }

  async function sendOnce(): Promise<void> {
    const sensorId = effectiveSensorId.value
    if (!sensorId) return
    await send(sensorId, temperature.value, humidity.value)
  }

  async function triggerAlert(): Promise<void> {
    const sensorId = mode.value === 'zone' ? selectedSensor.value : effectiveSensorId.value
    if (!sensorId) return
    for (let i = 0; i < 3; i++) {
      await send(sensorId, CRITICAL_TEMP + i * 0.1, humidity.value)
    }
  }

  async function resetZone(): Promise<void> {
    const sensorId = mode.value === 'zone' ? selectedSensor.value : effectiveSensorId.value
    if (!sensorId) return
    await send(sensorId, NORMAL_TEMP, humidity.value)
  }

  async function hardReset(): Promise<void> {
    isSending.value = true
    try {
      await apiService.resetAll()
      logs.value = []
    } finally {
      isSending.value = false
    }
  }

  return {
    isOpen,
    mode,
    zones,
    allSensors,
    selectedZone,
    selectedSensor,
    customSensorId,
    temperature,
    humidity,
    logs,
    isSending,
    effectiveSensorId,
    sensorsForZone,
    toggle,
    setMode,
    selectZone,
    selectSensor,
    sendOnce,
    triggerAlert,
    resetZone,
    hardReset,
  }
})
