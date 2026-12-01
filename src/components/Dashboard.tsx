import { EnergyMixPieChart } from '@/components/charts/EnergyMixPieChart';
import { ChargingWindowLength } from '@/components/forms/ChargingWindowLength';
import ReservationsSection from '@/components/reservation/ReservationsSection';
import { useAverageEnergySources } from '@/hooks/useAverageEnergySources';
import { DailyEnergyMix } from '@/types/energy';
import { t } from '@/i18n';

export default function Dashboard() {
  const { data, loading, error } = useAverageEnergySources();

  const days: DailyEnergyMix[] = data ? [data.today, data.tomorrow, data.afterTomorrow] : [];

  return (
    <div className="dashboard">
      <div className="card card-green">
        <h2>{t('dashboard.title')}</h2>
      </div>

      <div className="card card-gray">
        <h3>{t('dashboard.forecastTitle')}</h3>
        <h4>{t('dashboard.forecastDescription')}</h4>
        {loading && (
          <p className="loading-status" role="status">
            {t('dashboard.forecastLoading')}
          </p>
        )}
        {error && <p style={{ color: 'red' }}>{t('dashboard.error', { message: error })}</p>}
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
        <h3>{t('dashboard.recommendationTitle')}</h3>
        <h4>{t('dashboard.recommendationDescription')}</h4>
        <ChargingWindowLength />
      </div>

      <ReservationsSection />
    </div>
  );
}

function getDayLabel(index: number, date: string): string {
  const labels = [
    t('dashboard.days.today'),
    t('dashboard.days.tomorrow'),
    t('dashboard.days.dayAfterTomorrow'),
  ];
  return labels[index] ?? date;
}