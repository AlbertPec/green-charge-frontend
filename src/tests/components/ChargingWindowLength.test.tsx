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

describe('ChargingWindowLength', () => {

  beforeEach(() => {
    mockRequest.mockClear()
  })

  test('Shows form with deafult value', () => {
    render(<ChargingWindowLength />)

    expect(screen.getByText('Charging time selection')).toBeInTheDocument()
    expect(screen.getByDisplayValue('1')).toBeInTheDocument()
    expect(screen.getByText('Calculate')).toBeInTheDocument()
  })


  test('Calls requestRecommendation after submit', () => {
    render(<ChargingWindowLength />)

    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '3' } })

    fireEvent.click(screen.getByText('Calculate'))

    expect(mockRequest).toHaveBeenCalledWith(3)
  })
})
