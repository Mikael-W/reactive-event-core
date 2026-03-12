import type { ZoneHealth, TelemetryPayload } from '@/types/zone.types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!response.ok && response.status !== 204) {
    throw new Error(`HTTP ${response.status} on ${path}`)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T
  }
  return response.json() as Promise<T>
}

export const apiService = {
  fetchZones(): Promise<ZoneHealth[]> {
    return request<ZoneHealth[]>('/zones')
  },

  fetchZoneHealth(zoneId: string): Promise<ZoneHealth> {
    return request<ZoneHealth>(`/zones/${zoneId}/health`)
  },

  sendTelemetry(sensorId: string, payload: TelemetryPayload): Promise<void> {
    return request<void>(`/sensors/${sensorId}/telemetry`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  resetAll(): Promise<void> {
    return request<void>('/zones/reset', { method: 'DELETE' })
  },
}
