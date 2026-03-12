import type { ZoneStatus, ZoneStatusClasses } from '@/types/zone.types'

export const STATUS_MAP: Record<ZoneStatus, ZoneStatusClasses> = {
  HEALTHY: {
    border: 'border-emerald-500',
    badge: 'bg-emerald-500/10 border-emerald-500/20',
    badgeText: 'text-emerald-400',
    icon: 'fa-snowflake',
    iconColor: 'text-white',
    tempBg: 'bg-navy-900/50',
    tempBorder: 'border-white/5',
    tempText: 'text-white',
    animate: false,
  },
  WARNING: {
    border: 'border-amber-500',
    badge: 'bg-amber-500/10 border-amber-500/20',
    badgeText: 'text-amber-400',
    icon: 'fa-snowflake',
    iconColor: 'text-white',
    tempBg: 'bg-navy-900/50',
    tempBorder: 'border-amber-500/20',
    tempText: 'text-amber-400',
    animate: true,
  },
  CRITICAL: {
    border: 'border-red-500',
    badge: 'bg-red-500/10 border-red-500/20',
    badgeText: 'text-red-400',
    icon: 'fa-triangle-exclamation',
    iconColor: 'text-red-500',
    tempBg: 'bg-red-500/10',
    tempBorder: 'border-red-500/30',
    tempText: 'text-red-400',
    animate: false,
  },
}
