import { EnergyMixPieChart } from '@/components/charts/EnergyMixPieChart';
import { ChargingWindowLength } from '@/components/forms/ChargingWindowLength';
import ReservationsSection from '@/components/reservation/ReservationsSection';
import { useAverageEnergySources } from '@/hooks/useAverageEnergySources';
import { DailyEnergyMix } from '@/types/energy';

export default function Dashboard() {
  const { data, loading, error } = useAverageEnergySources();

  const days: DailyEnergyMix[] = data ? [data.today, data.tomorrow, data.afterTomorrow] : [];

  return (
    <div className="dashboard">
      <div className="card card-green">
        <h2>Energy Mix Overview</h2>
      </div>

      <div className="card card-gray">
        <h3>Energy mix forecast</h3>
        <h4>Displays the UK's current and forecast energy generation mix.</h4>
        {loading && <p>Loading energy mix data...</p>}
        {error && <p style={{ color: 'red' }}>Error: {error}</p>}
        {!loading && !error && (
          <div className="energy-mix-grid">
            {days.map((day: DailyEnergyMix, index: number) => (
              <EnergyMixPieChart
                key={day.date}
                data={day}
                title={getDayLabel(index, day.date)}
                greenShareValue={day.cleanEnergyPercentage}
              />
            ))}
          </div>
        )}
      </div>

      <div className="card card-green">
        <h3>Charging recommendation</h3>
        <h4>Calculating the optimal time window - in terms of clean energy share - for charging an electric car in the next two days.</h4>
        <ChargingWindowLength />
      </div>

      <ReservationsSection />
    </div>
  );
}

function getDayLabel(index: number, date: string): string {
  const labels = ['Today', 'Tomorrow', 'Day after tomorrow'];
  return labels[index] ?? date;
}