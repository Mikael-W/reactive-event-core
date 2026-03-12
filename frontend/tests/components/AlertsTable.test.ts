import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import AlertsTable from '@/components/alerts/AlertsTable.vue'
import { useAlertsStore } from '@/stores/alerts.store'

vi.mock('chart.js', () => ({ Chart: { register: vi.fn() } }))

describe('given an AlertsTable component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('when the store has no alerts', () => {
    test('then the empty state message is shown', () => {
      const wrapper = mount(AlertsTable)

      expect(wrapper.text()).toContain('No alerts yet')
    })
  })

  describe('when the store has multiple alerts', () => {
    test('then one row per alert is rendered', async () => {
      const store = useAlertsStore()
      store.addCriticalAlert('zone-c', 5.4)
      store.addLockAlert('zone-b')

      const wrapper = mount(AlertsTable)
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('tbody tr').length).toBe(2)
    })

    test('then the zone ID appears in the table', async () => {
      const store = useAlertsStore()
      store.addCriticalAlert('zone-x', 6.1)

      const wrapper = mount(AlertsTable)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('zone-x')
    })
  })

  describe('when the Clear button is clicked', () => {
    test('then all alerts are removed from the store', async () => {
      const store = useAlertsStore()
      store.addCriticalAlert('zone-a', 5.0)

      const wrapper = mount(AlertsTable)
      await wrapper.vm.$nextTick()
      await wrapper.find('button').trigger('click')

      expect(store.alerts).toHaveLength(0)
    })
  })
})
