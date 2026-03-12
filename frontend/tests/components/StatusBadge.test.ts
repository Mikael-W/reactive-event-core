import { mount } from '@vue/test-utils'
import StatusBadge from '@/components/common/StatusBadge.vue'
import type { ZoneStatus } from '@/types/zone.types'

describe('given a StatusBadge component', () => {
  describe('when status is HEALTHY', () => {
    test('then HEALTHY text and emerald class are rendered', () => {
      const wrapper = mount(StatusBadge, { props: { status: 'HEALTHY' as ZoneStatus } })

      expect(wrapper.text()).toBe('HEALTHY')
      expect(wrapper.classes()).toContain('text-emerald-400')
    })

    test('then animate-pulse is not applied', () => {
      const wrapper = mount(StatusBadge, { props: { status: 'HEALTHY' as ZoneStatus } })

      expect(wrapper.classes()).not.toContain('animate-pulse')
    })
  })

  describe('when status is WARNING', () => {
    test('then WARNING text and amber class are rendered', () => {
      const wrapper = mount(StatusBadge, { props: { status: 'WARNING' as ZoneStatus } })

      expect(wrapper.text()).toBe('WARNING')
      expect(wrapper.classes()).toContain('text-amber-400')
    })

    test('then animate-pulse is applied', () => {
      const wrapper = mount(StatusBadge, { props: { status: 'WARNING' as ZoneStatus } })

      expect(wrapper.classes()).toContain('animate-pulse')
    })
  })

  describe('when status is CRITICAL', () => {
    test('then CRITICAL text and red class are rendered', () => {
      const wrapper = mount(StatusBadge, { props: { status: 'CRITICAL' as ZoneStatus } })

      expect(wrapper.text()).toBe('CRITICAL')
      expect(wrapper.classes()).toContain('text-red-400')
    })
  })
})
