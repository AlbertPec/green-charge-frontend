import { render, screen, fireEvent } from '@testing-library/react'
import { act } from '@testing-library/react'
import { ChargingWindowLength } from '@/components/forms/ChargingWindowLength'

const mockRequest = jest.fn()
let mockRecommendationState: any
let mockForecastState: any

jest.mock('@/hooks/useChargingRecommendation', () => ({
  useChargingRecommendation: () => mockRecommendationState
}))
jest.mock('@/hooks/useCleanEnergyForecast', () => ({
  useCleanEnergyForecast: () => mockForecastState,
}))
jest.mock('@/components/charging/ChargingTimeline', () => ({
  ChargingTimeline: ({ intervals, windowStart, windowEnd }: any) => (
    <div data-testid="charging-timeline">
      {`${intervals.length}:${windowStart ?? ""}:${windowEnd ?? ""}`}
    </div>
  ),
}))

describe('ChargingWindowLength', () => {

  beforeEach(() => {
    mockRequest.mockClear()
    mockRecommendationState = { result: null, loading: false, error: null, requestRecommendation: mockRequest }
    mockForecastState = { data: [], loading: false, error: null }
  })

  test('Shows form with deafult value', () => {
    render(<ChargingWindowLength />)

    expect(screen.getByText('Charging time')).toBeInTheDocument()
    expect(screen.getByDisplayValue('3')).toBeInTheDocument()
    expect(screen.getByText('Find best window')).toBeInTheDocument()
  })


  test('Calls requestRecommendation after submit', () => {
    render(<ChargingWindowLength />)

    const input = screen.getByRole('slider')
    fireEvent.change(input, { target: { value: '3' } })

    fireEvent.click(screen.getByText('Find best window'))

    expect(mockRequest).toHaveBeenCalledWith(3)
  })
})

describe("planned coverage", () => {
  test("updates the displayed duration when the range slider changes", () => {
    render(<ChargingWindowLength />)
    fireEvent.change(screen.getByRole("slider"), { target: { value: "5" } })
    expect(screen.getByText("5 h")).toBeInTheDocument()
  })

  test("shows recommendation and forecast loading states", () => {
    mockRecommendationState = { ...mockRecommendationState, loading: true }
    mockForecastState = { data: [], loading: true, error: null }
    render(<ChargingWindowLength />)
    expect(screen.getByRole("status")).toHaveTextContent("Loading...")
    expect(screen.getByRole("status")).toHaveClass("loading-status")
  })

  test("shows a slow-loading message after four seconds", () => {
    jest.useFakeTimers()
    mockRecommendationState = { ...mockRecommendationState, loading: true }
    render(<ChargingWindowLength />)
    act(() => { jest.advanceTimersByTime(4000) })
    expect(screen.getByRole("status")).toHaveTextContent(/server is waking up.*3 minutes/i)
    jest.useRealTimers()
  })

  test("shows recommendation and forecast errors", () => {
    mockRecommendationState = { ...mockRecommendationState, error: "Recommendation failed" }
    mockForecastState = { data: [], loading: false, error: "Forecast failed" }
    render(<ChargingWindowLength />)
    expect(screen.getByText("Recommendation failed")).toBeInTheDocument()
    expect(screen.getByText("Forecast failed")).toBeInTheDocument()
  })

  test("renders recommendation metrics and compares them with the forecast average", () => {
    mockRecommendationState = {
      result: {
        windowDateTimeStart: "2026-12-01T10:00:00",
        windowDateTimeEnd: "2026-12-01T13:00:00",
        avgCleanEnergyPercentage: 75,
      },
      loading: false,
      error: null,
      requestRecommendation: mockRequest,
    }
    mockForecastState = {
      data: [
        { from: "2026-12-01T10:00:00", to: "2026-12-01T10:30:00", cleanEnergyPercentage: 50 },
        { from: "2026-12-01T10:30:00", to: "2026-12-01T11:00:00", cleanEnergyPercentage: 70 },
      ],
      loading: false,
      error: null,
    }
    render(<ChargingWindowLength />)
    expect(screen.getByText("75.0%")).toBeInTheDocument()
    expect(screen.getByText("+15.0 pp vs. the 48-hour average")).toBeInTheDocument()
  })

  test("renders the charging timeline with the recommended window", () => {
    const intervals = [
      { from: "2026-12-01T10:00:00", to: "2026-12-01T10:30:00", cleanEnergyPercentage: 70 },
    ]
    mockRecommendationState = {
      result: {
        windowDateTimeStart: "2026-12-01T10:00:00",
        windowDateTimeEnd: "2026-12-01T11:00:00",
        avgCleanEnergyPercentage: 70,
      },
      loading: false,
      error: null,
      requestRecommendation: mockRequest,
    }
    mockForecastState = { data: intervals, loading: false, error: null }
    render(<ChargingWindowLength />)
    expect(screen.getByTestId("charging-timeline")).toHaveTextContent(
      "1:2026-12-01T10:00:00:2026-12-01T11:00:00",
    )
  })

  test("disables submission while recommendation loading", () => {
    mockRecommendationState = { ...mockRecommendationState, loading: true }
    render(<ChargingWindowLength />)
    expect(screen.getByRole("button", { name: "Find best window" })).toBeDisabled()
  })
})
