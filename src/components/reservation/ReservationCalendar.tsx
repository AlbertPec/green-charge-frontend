import { useMemo } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import type { DatesSetArg } from "@fullcalendar/core";
import type { ChargerScheduleSlot, UtcLocalDateTime } from "@/types/charger";
import { toApiDateTime } from "@/utils/dateTime";
import { slotsToEvents } from "@/utils/chargerEvents";
import { t } from "@/i18n";

interface Props {
  /** Busy slots for the selected charger; null when no charger or data is available. */
  slots: ChargerScheduleSlot[] | null;
  loading: boolean;
  error: string | null;
  hasCharger: boolean;
  /** Called on initialization and whenever the displayed week changes. */
  onRangeChange: (from: UtcLocalDateTime, to: UtcLocalDateTime) => void;
  onRetry?: () => void;
}

const TIME_24H = { hour: "2-digit", minute: "2-digit", hour12: false } as const;

export function ReservationCalendar({
  slots,
  loading,
  error,
  hasCharger,
  onRangeChange,
  onRetry,
}: Props) {
  const events = useMemo(() => (slots ? slotsToEvents(slots) : []), [slots]);

  const handleDatesSet = (arg: DatesSetArg) =>
    onRangeChange(toApiDateTime(arg.start), toApiDateTime(arg.end));

  return (
    <div className="reservation-calendar" aria-busy={loading}>
      {!hasCharger && (
        <p className="reservation-calendar__hint">{t("calendar.pickCharger")}</p>
      )}
      {error && (
        <div className="reservation-calendar__error" role="alert">
          {t("calendar.error")}
          {onRetry && (
            <button type="button" className="btn" onClick={onRetry}>
              {t("common.retry")}
            </button>
          )}
        </div>
      )}
      <div className={loading ? "reservation-calendar__body reservation-calendar__body--loading" : "reservation-calendar__body"}>
        <FullCalendar
          plugins={[timeGridPlugin]}
          initialView="timeGridWeek"
          firstDay={1}
          headerToolbar={{ left: "prev,next today", center: "title", right: "" }}
          allDaySlot={false}
          slotDuration="00:30:00"
          slotLabelInterval="01:00:00"
          scrollTime="07:00:00"
          slotLabelFormat={TIME_24H}
          eventTimeFormat={TIME_24H}
          nowIndicator
          height={560}
          editable={false}
          selectable={false}
          events={events}
          datesSet={handleDatesSet}
        />
      </div>
    </div>
  );
}