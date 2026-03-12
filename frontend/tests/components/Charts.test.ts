import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import TemperatureHistoryChart from '@/components/charts/TemperatureHistoryChart.vue'
import SystemStatusDonut from '@/components/charts/SystemStatusDonut.vue'
import { useZonesStore } from '@/stores/zones.store'
import * as apiServiceModule from '@/services/api.service'
import * as sseServiceModule from '@/services/sse.service'

vi.mock('@/services/api.service', () => ({ apiService: { fetchZones: vi.fn() } }))
vi.mock('@/services/sse.service', () => ({
  sseService: { connect: vi.fn(), disconnect: vi.fn(), onZoneUpdate: vi.fn(), onReset: vi.fn(), onConnectionChange: vi.fn() },
}))
vi.mock('chart.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('chart.js')>()
  return { ...actual }
})
vi.mock('vue-chartjs', () => ({
  Bar: { template: '<canvas data-testid="bar-chart" />' },
  Doughnut: { template: '<canvas data-testid="donut-chart" />' },
}))

describe('given a TemperatureHistoryChart component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when the component is rendered', () => {
    test('then the section title is visible', () => {
      const wrapper = mount(TemperatureHistoryChart)

      expect(wrapper.text()).toContain('Temperature History')
    })

    test('then the bar chart element is rendered', () => {
      const wrapper = mount(TemperatureHistoryChart)

      expect(wrapper.find('[data-testid="bar-chart"]').exists()).toBe(true)
    })
  })

  describe('when zone history is available in the store', () => {
    test('then the component renders without errors', async () => {
      const store = useZonesStore()
      store.applyZoneUpdate({ zoneId: 'zone-a', status: 'HEALTHY', locked: false })
      store.appendTempReading('zone-a', -18.5)
      store.appendTempReading('zone-a', -18.2)

      const wrapper = mount(TemperatureHistoryChart)
      await wrapper.vm.$nextTick()

      expect(wrapper.find('[data-testid="bar-chart"]').exists()).toBe(true)
    })
  })
})

describe('given a SystemStatusDonut component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('when the component is rendered', () => {
    test('then the section title is visible', () => {
      const wrapper = mount(SystemStatusDonut)

      expect(wrapper.text()).toContain('System Status Overview')
    })

    test('then the donut chart canvas is rendered', () => {
      const wrapper = mount(SystemStatusDonut)

      expect(wrapper.find('[data-testid="donut-chart"]').exists()).toBe(true)
    })
  })

  describe('when there are no zones in the store', () => {
    test('then the uptime displays a dash', () => {
      const wrapper = mount(SystemStatusDonut)

      expect(wrapper.text()).toContain('—')
    })
  })

  describe('when all zones are healthy', () => {
    test('then the uptime shows 100%', async () => {
      const store = useZonesStore()
      store.applyZoneUpdate({ zoneId: 'zone-a', status: 'HEALTHY', locked: false })
      store.applyZoneUpdate({ zoneId: 'zone-b', status: 'HEALTHY', locked: false })

      const wrapper = mount(SystemStatusDonut)
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('100%')
    })
  })
})
