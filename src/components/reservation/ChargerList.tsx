import type { Charger, ChargerScheduleSlot } from "@/types/charger";
import { getAvailability } from "@/utils/chargerStatus";
import { formatTime } from "@/utils/dateFormat";

interface Props {
  chargers: Charger[] | null;
  loading: boolean;
  error: string | null;
  selectedId: number | null;
  onSelect: (charger: Charger) => void;
  /**
   * Zajęte sloty WYBRANEJ ładowarki. Przekaż null, gdy dane nie obejmują
   * dzisiejszego dnia (np. kalendarz pokazuje inny tydzień): status się wtedy ukryje.
   */
  selectedSlots?: ChargerScheduleSlot[] | null;
  onRetry?: () => void;
  now?: Date;
}

export function ChargerList({
  chargers,
  loading,
  error,
  selectedId,
  onSelect,
  selectedSlots = null,
  onRetry,
  now = new Date(),
}: Props) {
  if (loading && !chargers) return <p role="status">Ładowanie ładowarek…</p>;

  if (error) {
    return (
      <div className="charger-list__message" role="alert">
        Nie udało się pobrać listy ładowarek.
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry}>
            Spróbuj ponownie
          </button>
        )}
      </div>
    );
  }

  if (!chargers || chargers.length === 0) {
    return <p className="charger-list__message">Brak dostępnych ładowarek.</p>;
  }

  return (
    <ul className="charger-list">
      {chargers.map((charger) => {
        const selected = charger.id === selectedId;
        const availability =
          selected && selectedSlots ? getAvailability(selectedSlots, now) : null;

        return (
          <li key={charger.id}>
            <button
              type="button"
              className={`charger-card${selected ? " charger-card--selected" : ""}`}
              aria-pressed={selected}
              onClick={() => onSelect(charger)}
            >
              <span className="charger-card__name">{charger.name}</span>
              <span className="charger-card__meta">
                {charger.location} · {charger.powerKw} kW
              </span>
              {availability && (
                <span
                  className={`charger-card__status charger-card__status--${availability.state}`}
                >
                  {availability.state === "free"
                    ? "Wolna teraz"
                    : `Zajęta do ${formatTime(availability.until)}`}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}