export type ZoneStatus = 'HEALTHY' | 'WARNING' | 'CRITICAL'

export type ZoneStatusClasses = {
  border: string
  badge: string
  badgeText: string
  icon: string
  iconColor: string
  tempBg: string
  tempBorder: string
  tempText: string
  animate: boolean
}

export type ZoneHealth = {
  zoneId: string
  status: ZoneStatus
  locked: boolean
}

export type TelemetryPayload = {
  temp: number
  humidity: number
}

export type Alert = {
  id: string
  timestamp: string
  zoneId: string
  event: string
  value: string
  status: 'Triggered' | 'System' | 'Resolved'
}

export type SimulatorLog = {
  timestamp: string
  sensorId: string
  temp: number
  humidity: number
  httpStatus: number
  ok: boolean
}

export type TempReading = {
  value: number
  timestamp: string
}
