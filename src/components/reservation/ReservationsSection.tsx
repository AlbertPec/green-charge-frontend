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
import { rangeIncludes } from '@/utils/chargerEvents';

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

  // Domyślnie pierwsza ładowarka, bez useEffect
  const selectedCharger =
    chargers.data?.find((c) => c.id === selectedId) ?? chargers.data?.[0] ?? null;

  // Dopóki kalendarz nie ogłosił zakresu, nie pobieramy harmonogramu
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

  // Po sukcesie i po błędzie (np. 409) dane są nieaktualne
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
        <h2>Rezerwacja ładowarki</h2>
      </div>

      <div className="card card-gray">
        <h3>Kalendarz tygodnia</h3>
        <h4>Zajęte terminy wybranej ładowarki (tylko podgląd).</h4>
        <ReservationCalendar
          slots={schedule.data}
          loading={schedule.loading}
          error={schedule.error}
          hasCharger={selectedCharger !== null}
          onRangeChange={handleRangeChange}
          onRetry={schedule.refetch}
        />
      </div>

      <div className="reservations-grid">
        <div className="card card-gray">
          <h3>1. Wybierz ładowarkę</h3>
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
          <h3>2. Ustaw termin</h3>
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
        <h3>3. Moje rezerwacje</h3>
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