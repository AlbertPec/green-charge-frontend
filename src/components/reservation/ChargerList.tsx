import type { Charger, ChargerScheduleSlot } from "@/types/charger";
import { getAvailability } from "@/utils/reservation/chargerStatus";
import { formatTime } from "@/utils/dateFormat";
import { t } from "@/i18n";

interface Props {
  chargers: Charger[] | null;
  loading: boolean;
  error: string | null;
  selectedId: number | null;
  onSelect: (charger: Charger) => void;
  /**
   * Busy slots for the selected charger. Pass null when the data does not cover
   * today (for example, when the calendar shows another week) to hide the status.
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
  if (loading && !chargers) return <p role="status">{t("chargerList.loading")}</p>;

  if (error) {
    return (
      <div className="charger-list__message" role="alert">
        {t("chargerList.error")}
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry}>
            {t("common.retry")}
          </button>
        )}
      </div>
    );
  }

  if (!chargers || chargers.length === 0) {
    return <p className="charger-list__message">{t("chargerList.empty")}</p>;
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
                    ? t("chargerList.freeNow")
                    : t("chargerList.busyUntil", { time: formatTime(availability.until) })}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}