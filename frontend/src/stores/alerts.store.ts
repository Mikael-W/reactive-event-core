import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Alert } from '@/types/zone.types'

export const useAlertsStore = defineStore('alerts', () => {
  const alerts = ref<Alert[]>([])

  const recentAlerts = computed(() => [...alerts.value].reverse().slice(0, 10))
  const unreadCount = computed(() => alerts.value.filter(a => a.status === 'Triggered').length)

  function addAlert(alert: Alert): void {
    alerts.value.push(alert)
  }

  function clearAlerts(): void {
    alerts.value = []
  }

  function addCriticalAlert(zoneId: string, temp: number): void {
    addAlert({
      id: `${Date.now()}-${zoneId}`,
      timestamp: new Date().toLocaleString('fr-FR'),
      zoneId,
      event: 'Temp Threshold Exceeded',
      value: `${temp}°C`,
      status: 'Triggered',
    })
  }

  function addLockAlert(zoneId: string): void {
    addAlert({
      id: `${Date.now()}-lock-${zoneId}`,
      timestamp: new Date().toLocaleString('fr-FR'),
      zoneId,
      event: 'Zone Locked',
      value: '-',
      status: 'System',
    })
  }

  return {
    alerts,
    recentAlerts,
    unreadCount,
    addAlert,
    addCriticalAlert,
    addLockAlert,
    clearAlerts,
  }
})
