import { resolveZoneStatusClasses, useZoneStatus } from '@/composables/useZoneStatus'
import type { ZoneStatus } from '@/types/zone.types'

describe('given resolveZoneStatusClasses', () => {
  describe('when called with each valid status', () => {
    const statuses: ZoneStatus[] = ['HEALTHY', 'WARNING', 'CRITICAL']

    statuses.forEach(status => {
      test(`then non-empty class strings are returned for ${status}`, () => {
        const cls = resolveZoneStatusClasses(status)

        expect(cls.border).toBeTruthy()
        expect(cls.badge).toBeTruthy()
        expect(cls.badgeText).toBeTruthy()
      })
    })
  })

  describe('when animate is checked per status', () => {
    test('then only WARNING has animate set to true', () => {
      expect(resolveZoneStatusClasses('WARNING').animate).toBe(true)
      expect(resolveZoneStatusClasses('HEALTHY').animate).toBe(false)
      expect(resolveZoneStatusClasses('CRITICAL').animate).toBe(false)
    })
  })

  describe('when called with an unknown status', () => {
    test('then HEALTHY classes are returned as fallback', () => {
      const cls = resolveZoneStatusClasses('UNKNOWN' as ZoneStatus)

      expect(cls.border).toBe(resolveZoneStatusClasses('HEALTHY').border)
    })
  })
})

describe('given useZoneStatus', () => {
  describe('when called with CRITICAL', () => {
    test('then the returned computed ref contains the red badge text class', () => {
      const { classes } = useZoneStatus('CRITICAL')

      expect(classes.value.badgeText).toBe('text-red-400')
    })
  })
})
