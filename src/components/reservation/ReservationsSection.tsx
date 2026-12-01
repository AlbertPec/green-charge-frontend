import { useCallback, useState } from 'react';
import { ChargerList } from '@/components/reservation/ChargerList';
import { MyReservations } from '@/components/reservation/MyReservations';
import { ReservationCalendar } from '@/components/reservation/ReservationCalendar';
import { ReservationForm } from '@/components/reservation/ReservationFrom';
import { useChargerSchedule } from '@/hooks/useChargerSchedule';
import { useChargers } from '@/hooks/useChargers';
import { useReservationActions } from '@/hooks/useReservationActions';
import { useReservations } from '@/hooks/useReservations';
import type { CreateReservationRequest, UtcLocalDateTime } from '@/types/charger';
import { rangeIncludes } from '@/utils/reservation/chargerEvents';
import { t } from '@/i18n';

interface Range {
  from: UtcLocalDateTime;
  to: UtcLocalDateTime;
}

export default function ReservationsSection() {
  const chargers = useChargers();
  const reservations = useReservations();
  const actions = useReservationActions();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [range, setRange] = useState<Range | null>(null);

  // Select the first charger by default without an effect.
  const selectedCharger =
    chargers.data?.find((c) => c.id === selectedId) ?? chargers.data?.[0] ?? null;

  // Wait for the calendar to report a range before fetching the schedule.
  const schedule = useChargerSchedule(
    range ? (selectedCharger?.id ?? null) : null,
    range?.from ?? '',
    range?.to ?? '',
  );

  const handleRangeChange = useCallback(
    (from: UtcLocalDateTime, to: UtcLocalDateTime) =>
      setRange((prev) => (prev && prev.from === from && prev.to === to ? prev : { from, to })),
    [],
  );

  const weekIncludesToday = range ? rangeIncludes(range.from, range.to, new Date()) : false;

  // Refresh because the data is stale after either success or failure (for example, a 409).
  const refreshAll = () => {
    reservations.refetch();
    schedule.refetch();
  };

  const handleCreate = async (request: CreateReservationRequest) => {
    try {
      return await actions.createReservation(request);
    } finally {
      refreshAll();
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await actions.cancelReservation(id);
    } finally {
      refreshAll();
    }
  };

  return (
    <div className="reservations-page">
      <div className="card card-green">
        <h2>{t('reservationsSection.title')}</h2>
      </div>

      <div className="card card-gray">
        <h3>{t('reservationsSection.calendarTitle')}</h3>
        <h4>{t('reservationsSection.calendarDescription')}</h4>
        <ReservationCalendar
          reservations={reservations.data}
          loading={reservations.loading}
          error={reservations.error}
          scheduleError={schedule.error}
          onRangeChange={handleRangeChange}
          onRetry={reservations.refetch}
          onScheduleRetry={schedule.refetch}
        />
      </div>

      <div className="reservations-grid">
        <div className="card card-gray">
          <h3>{t('reservationsSection.chooseCharger')}</h3>
          <ChargerList
            chargers={chargers.data}
            loading={chargers.loading}
            error={chargers.error}
            selectedId={selectedCharger?.id ?? null}
            onSelect={(charger) => setSelectedId(charger.id)}
            selectedSlots={weekIncludesToday ? schedule.data : null}
          />
        </div>

        <div className="card card-gray">
          <h3>{t('reservationsSection.setTime')}</h3>
          <ReservationForm
            charger={selectedCharger}
            slots={schedule.data}
            slotsRange={range}
            scheduleLoading={schedule.loading}
            onSubmit={handleCreate}
          />
        </div>
      </div>

      <div className="card card-gray">
        <h3>{t('reservationsSection.myReservations')}</h3>
        <MyReservations
          reservations={reservations.data}
          loading={reservations.loading}
          error={reservations.error}
          onRetry={reservations.refetch}
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
}