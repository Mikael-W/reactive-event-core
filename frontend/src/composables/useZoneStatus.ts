import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import type { ZoneStatus, ZoneStatusClasses } from '@/types/zone.types'
import { STATUS_MAP } from '@/composables/constants/zone-status.constants'

export function useZoneStatus(status: ZoneStatus): { classes: ComputedRef<ZoneStatusClasses> } {
  const classes = computed(() => STATUS_MAP[status] ?? STATUS_MAP.HEALTHY)
  return { classes }
}

export function resolveZoneStatusClasses(status: ZoneStatus): ZoneStatusClasses {
  return STATUS_MAP[status] ?? STATUS_MAP.HEALTHY
}
