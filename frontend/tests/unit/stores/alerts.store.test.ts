import { setActivePinia, createPinia } from 'pinia'
import { useAlertsStore } from '@/stores/alerts.store'
import type { Alert } from '@/types/zone.types'

const buildAlert = (overrides: Partial<Alert> = {}): Alert => ({
  id: '1',
  timestamp: '2026-03-11 10:00:00',
  zoneId: 'zone-a',
  event: 'Temp Threshold Exceeded',
  value: '5.4°C',
  status: 'Triggered',
  ...overrides,
})

describe('given an alerts store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('when addAlert is called', () => {
    test('then the alert is appended to the list', () => {
      const store = useAlertsStore()
      const alert = buildAlert()

      store.addAlert(alert)

      expect(store.alerts).toHaveLength(1)
    })
  })

  describe('when recentAlerts is read', () => {
    test('then alerts are returned in reverse chronological order', () => {
      const store = useAlertsStore()
      store.addAlert(buildAlert({ id: '1', event: 'first' }))
      store.addAlert(buildAlert({ id: '2', event: 'second' }))

      const recent = store.recentAlerts

      expect(recent[0].event).toBe('second')
      expect(recent[1].event).toBe('first')
    })

    test('then the result is capped at 10 entries', () => {
      const store = useAlertsStore()
      for (let i = 0; i < 15; i++) store.addAlert(buildAlert({ id: String(i) }))

      expect(store.recentAlerts.length).toBeLessThanOrEqual(10)
    })
  })

  describe('when unreadCount is read', () => {
    test('then only Triggered alerts are counted', () => {
      const store = useAlertsStore()
      store.addAlert(buildAlert({ status: 'Triggered' }))
      store.addAlert(buildAlert({ status: 'System' }))
      store.addAlert(buildAlert({ status: 'Resolved' }))

      expect(store.unreadCount).toBe(1)
    })
  })

  describe('when addCriticalAlert is called', () => {
    test('then a Triggered alert is created for the given zone', () => {
      const store = useAlertsStore()

      store.addCriticalAlert('zone-c', 5.4)

      expect(store.alerts[0].status).toBe('Triggered')
      expect(store.alerts[0].zoneId).toBe('zone-c')
      expect(store.alerts[0].value).toBe('5.4°C')
    })
  })

  describe('when addLockAlert is called', () => {
    test('then a System alert is created for the locked zone', () => {
      const store = useAlertsStore()

      store.addLockAlert('zone-b')

      expect(store.alerts[0].status).toBe('System')
      expect(store.alerts[0].event).toBe('Zone Locked')
    })
  })

  describe('when clearAlerts is called', () => {
    test('then the alerts list is emptied', () => {
      const store = useAlertsStore()
      store.addAlert(buildAlert())

      store.clearAlerts()

      expect(store.alerts).toHaveLength(0)
    })
  })
})
