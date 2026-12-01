import { useMemo } from 'react';
import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartOptions,
} from 'chart.js';

import type { DailyEnergyMix } from '@/types/energy';
import { t } from '@/i18n';

ChartJS.register(ArcElement, Tooltip, Legend);

interface EnergyMixPieChartProps {
  data: DailyEnergyMix;
  title: string;
  greenShareValue: number;
}

const FUEL_COLORS: Record<string, string> = {
  solar: '#27ae60',
  wind: '#2ecc71',
  hydro: '#1e8449',
  biomass: '#52be80',
  nuclear: '#16a085',
  coal: '#f1c40f',
  gas: '#f39c12',
  oil: '#f7dc6f',
};
const DEFAULT_FUEL_COLOR = '#95a5a6';

const getColorForSource = (source: string): string =>
  FUEL_COLORS[source.toLowerCase()] ?? DEFAULT_FUEL_COLOR;

const CHART_OPTIONS: ChartOptions<'pie'> = {
  responsive: true,
  plugins: {
    legend: { position: 'bottom' },
    tooltip: {
      callbacks: {
        label: (context) => `${context.label}: ${context.raw}%`,
      },
    },
  },
};

function getGreenPercentageColor(value: number): string {
  const v = Math.max(0, Math.min(100, value));

  let r, g, b;

  if (v < 50) {
    const t = v / 50;
    r = 231 + (241 - 231) * t;
    g = 76 + (196 - 76) * t;
    b = 60 + (15 - 60) * t;
  } else {
    const t = (v - 50) / 50;
    r = 241 + (39 - 241) * t;
    g = 196 + (174 - 196) * t;
    b = 15 + (96 - 15) * t;
  }

  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

function GreenEnergyPercentage({ value }: { value: number }) {
  return (
    <div
      className="energy-pie-green-percentage"
      style={{ color: getGreenPercentageColor(value) }}
    >
      {t('energyMix.greenEnergy', { value })}
    </div>
  );
}

export function EnergyMixPieChart({ data, title, greenShareValue }: EnergyMixPieChartProps) {
  const chartData = useMemo(() => {
    const labels: string[] = [];
    const values: number[] = [];
    const colors: string[] = [];

    for (const { fuel, perc } of data?.avgFuelShare ?? []) {
      if (perc <= 0) continue;
      labels.push(fuel);
      values.push(Number(perc.toFixed(2)));
      colors.push(getColorForSource(fuel));
    }

    return {
      labels,
      datasets: [{ data: values, backgroundColor: colors, borderWidth: 1 }],
    };
  }, [data]);

  if (chartData.labels.length === 0) {
    return (
      <div className="energy-pie-card">
        <h3 className="energy-pie-title">{title}</h3>
        <p>{t('energyMix.noData')}</p>
      </div>
    );
  }

  return (
    <div className="energy-pie-card">
      <h3 className="energy-pie-title">{title}</h3>

      <GreenEnergyPercentage value={Number(greenShareValue.toFixed(2))} />

      <div className="energy-pie-chart">
        <Pie
          data={chartData}
          options={CHART_OPTIONS}
          role="img"
          aria-label={t('energyMix.chartLabel', {
            title,
            percentage: greenShareValue.toFixed(1),
          })}
        />
      </div>
    </div>
  );
}