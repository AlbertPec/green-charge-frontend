import { render, screen, fireEvent } from '@testing-library/react'
import { ChargingWindowLength } from '@/components/forms/ChargingWindowLength'

const mockRequest = jest.fn()

jest.mock('@/hooks/useChargingRecommendation', () => ({
  useChargingRecommendation: () => ({
    result: null,
    loading: false,
    error: null,
    requestRecommendation: mockRequest
  })
}))
jest.mock('@/hooks/useCleanEnergyForecast', () => ({
  useCleanEnergyForecast: () => ({
    data: [],
    loading: false,
    error: null,
  }),
}))

describe('ChargingWindowLength', () => {

  beforeEach(() => {
    mockRequest.mockClear()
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
