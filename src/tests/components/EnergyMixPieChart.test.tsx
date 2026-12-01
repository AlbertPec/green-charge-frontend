import { render, screen } from '@testing-library/react'
import { EnergyMixPieChart } from '@/components/charts/EnergyMixPieChart'

jest.mock('react-chartjs-2', () => ({
  Pie: ({ data }: any) => (
    <div data-testid="pie-chart">
      {JSON.stringify(data)}
    </div>
  )
}))

describe('EnergyMixPieChart', () => {

  test('Shows information when no data', () => {
    render(
      <EnergyMixPieChart
        title="Energy mix"
        greenShareValue={0}
        data={{ date: '2026-01-01', avgFuelShare: [], cleanEnergyPercentage: 0 }}
      />
    )

    expect(screen.getByText('Energy mix')).toBeInTheDocument()
    expect(screen.getByText('No energy source data available')).toBeInTheDocument()
  })


  test('Shows chart and green energy percentage', () => {
    render(
      <EnergyMixPieChart
        title="Daily energy"
        greenShareValue={42.123}
        data={{
          date: '2026-01-01',
          avgFuelShare: [
            { fuel: 'solar', perc: 20 },
            { fuel: 'wind', perc: 22 },
            { fuel: 'coal', perc: 58 }
          ],
          cleanEnergyPercentage: 42.12,
        }}
      />
    )

    expect(screen.getByText('Daily energy')).toBeInTheDocument()

    expect(screen.getByText('Green energy: 42.12%')).toBeInTheDocument()

    expect(screen.getByTestId('pie-chart')).toBeInTheDocument()

    expect(screen.getByTestId('pie-chart').textContent)
      .toContain('solar')
  })
})
