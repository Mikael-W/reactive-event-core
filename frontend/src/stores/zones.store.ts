import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ZoneHealth, TempReading } from '@/types/zone.types'
import { apiService } from '@/services/api.service'
import { sseService } from '@/services/sse.service'

const MAX_HISTORY = 20

export const useZonesStore = defineStore('zones', () => {
  const zones = ref<Map<string, ZoneHealth>>(new Map())
  const tempHistory = ref<Map<string, TempReading[]>>(new Map())
  const sseConnected = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const zoneList = computed(() => Array.from(zones.value.values()))

  const totalZones = computed(() => zones.value.size)
  const criticalCount = computed(() => zoneList.value.filter(z => z.status === 'CRITICAL').length)
  const lockedCount = computed(() => zoneList.value.filter(z => z.locked).length)

  function appendTempReading(zoneId: string, temp: number): void {
    const history = tempHistory.value.get(zoneId) ?? []
    const updated = [
      ...history,
      { value: temp, timestamp: new Date().toISOString() },
    ].slice(-MAX_HISTORY)
    tempHistory.value.set(zoneId, updated)
  }

  function applyZoneUpdate(zone: ZoneHealth): void {
    zones.value.set(zone.zoneId, zone)
  }

  function clearAll(): void {
    zones.value.clear()
    tempHistory.value.clear()
  }

  async function fetchZones(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const data = await apiService.fetchZones()
      data.forEach(z => zones.value.set(z.zoneId, z))
    } catch (e) {
      error.value = (e as Error).message
    } finally {
      loading.value = false
    }
  }

  function initSse(): void {
    sseService.onConnectionChange(connected => { sseConnected.value = connected })
    sseService.onZoneUpdate(zone => {
      applyZoneUpdate(zone)
    })
    sseService.onReset(() => clearAll())
    sseService.connect()
  }

  function teardownSse(): void {
    sseService.disconnect()
  }

  return {
    zones,
    tempHistory,
    sseConnected,
    loading,
    error,
    zoneList,
    totalZones,
    criticalCount,
    lockedCount,
    fetchZones,
    applyZoneUpdate,
    appendTempReading,
    clearAll,
    initSse,
    teardownSse,
  }
})
