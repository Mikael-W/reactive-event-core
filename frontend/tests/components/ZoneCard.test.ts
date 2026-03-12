import { mount } from '@vue/test-utils'
import ZoneCard from '@/components/zones/ZoneCard.vue'
import type { ZoneHealth, TempReading } from '@/types/zone.types'

vi.mock('chart.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('chart.js')>()
  return { ...actual }
})
vi.mock('vue-chartjs', () => ({ Line: { template: '<canvas />' } }))

const zone: ZoneHealth = { zoneId: 'zone-a', status: 'HEALTHY', locked: false }
const history: TempReading[] = [
  { value: -18.5, timestamp: new Date().toISOString() },
  { value: -18.3, timestamp: new Date().toISOString() },
]

describe('given a ZoneCard component', () => {
  describe('when rendered with a zone and its history', () => {
    test('then the zone ID is displayed', () => {
      const wrapper = mount(ZoneCard, { props: { zone, history } })

      expect(wrapper.text()).toContain('zone-a')
    })

    test('then the last temperature reading is shown', () => {
      const wrapper = mount(ZoneCard, { props: { zone, history } })

      expect(wrapper.text()).toContain('-18.3°C')
    })
  })

  describe('when history is empty', () => {
    test('then N/A is displayed instead of a temperature', () => {
      const wrapper = mount(ZoneCard, { props: { zone, history: [] } })

      expect(wrapper.text()).toContain('N/A')
    })
  })

  describe('when the zone is locked', () => {
    test('then the lock icon is shown', () => {
      const locked: ZoneHealth = { ...zone, locked: true }

      const wrapper = mount(ZoneCard, { props: { zone: locked, history } })

      expect(wrapper.find('i.fa-lock').exists()).toBe(true)
    })
  })

  describe('when the zone status is CRITICAL', () => {
    test('then an up-arrow icon is shown next to the temperature', () => {
      const critical: ZoneHealth = { ...zone, status: 'CRITICAL' }

      const wrapper = mount(ZoneCard, { props: { zone: critical, history } })

      expect(wrapper.find('i.fa-arrow-up').exists()).toBe(true)
    })

    test('then the red border class is applied', () => {
      const critical: ZoneHealth = { ...zone, status: 'CRITICAL' }

      const wrapper = mount(ZoneCard, { props: { zone: critical, history } })

      expect(wrapper.find('[class*="border-l-4"]').classes()).toContain('border-red-500')
    })
  })
})
