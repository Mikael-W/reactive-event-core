import { apiService } from '@/services/api.service'
import type { ZoneHealth } from '@/types/zone.types'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

function mockResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    headers: { get: () => null },
  } as unknown as Response
}

describe('given the api service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('when fetchZones is called and the server responds 200', () => {
    test('then the zone list is returned', async () => {
      const zones: ZoneHealth[] = [{ zoneId: 'zone-a', status: 'HEALTHY', locked: false }]
      mockFetch.mockResolvedValue(mockResponse(zones))

      const result = await apiService.fetchZones()

      expect(result).toEqual(zones)
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/zones'),
        expect.objectContaining({ headers: { 'Content-Type': 'application/json' } }),
      )
    })
  })

  describe('when fetchZones is called and the server responds 500', () => {
    test('then an error is thrown with the HTTP status', async () => {
      mockFetch.mockResolvedValue(mockResponse({}, 500))

      await expect(apiService.fetchZones()).rejects.toThrow('HTTP 500')
    })
  })

  describe('when fetchZoneHealth is called with a zone ID', () => {
    test('then the matching zone health is returned', async () => {
      const zone: ZoneHealth = { zoneId: 'zone-b', status: 'WARNING', locked: true }
      mockFetch.mockResolvedValue(mockResponse(zone))

      const result = await apiService.fetchZoneHealth('zone-b')

      expect(result.zoneId).toBe('zone-b')
    })
  })

  describe('when sendTelemetry is called', () => {
    test('then a POST request is sent to the correct endpoint with the payload', async () => {
      mockFetch.mockResolvedValue({ ok: true, status: 202, headers: { get: () => '0' } } as unknown as Response)

      await apiService.sendTelemetry('sensor-001', { temp: 5.4, humidity: 70 })

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/sensors/sensor-001/telemetry'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ temp: 5.4, humidity: 70 }),
        }),
      )
    })
  })

  describe('when resetAll is called', () => {
    test('then a DELETE request is sent to /zones/reset', async () => {
      mockFetch.mockResolvedValue({ ok: true, status: 204, headers: { get: () => '0' } } as unknown as Response)

      await apiService.resetAll()

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/zones/reset'),
        expect.objectContaining({ method: 'DELETE' }),
      )
    })
  })
})
