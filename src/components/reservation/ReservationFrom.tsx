import { useState, type FormEvent } from "react";
import { parseApiDate } from "@/utils/dateFormat";
import type {
  Charger,
  ChargerScheduleSlot,
  CreateReservationRequest,
  UtcLocalDateTime,
} from "@/types/charger";
import {
  addHours,
  fromLocalInputs,
  overlapsAnySlot,
  toApiDateTime,
  toLocalDateInput,
} from "@/utils/dateTime";
import { formatDateTime, formatTime } from "@/utils/dateFormat";
import { getErrorMessage } from "@/utils/errorMessages";
import { t } from "@/i18n";

const DURATIONS = [1, 2, 3, 4, 5, 6];
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0");
  return `${h}:${i % 2 ? "30" : "00"}`;
});

/** Find the next future start time on the hour or half-hour. */
function defaultStart(now: Date): { date: string; time: string } {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const next = Math.ceil((minutes + 1) / 30) * 30;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, next);
  return {
    date: toLocalDateInput(d),
    time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
  };
}

interface Props {
  charger: Charger | null;
  /** Busy slots for the selected charger; null until the data is available. */
  slots: ChargerScheduleSlot[] | null;
  scheduleLoading?: boolean;
  slotsRange?: { from: UtcLocalDateTime; to: UtcLocalDateTime } | null;
  /** Must reject on failure so the form can display the error. */
  onSubmit: (request: CreateReservationRequest) => Promise<unknown>;
}

export function ReservationForm({
  charger,
  slots,
  scheduleLoading = false,
  slotsRange = null,
  onSubmit,
}: Props) {
  const [initial] = useState(() => defaultStart(new Date()));
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [duration, setDuration] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const start = fromLocalInputs(date, time);
  const end = addHours(start, duration);
  const invalidDate = Number.isNaN(start.getTime());
  const inPast = !invalidDate && start.getTime() < Date.now();
  const covered =
  slots !== null &&
  (slotsRange
      ? start >= parseApiDate(slotsRange.from) && end <= parseApiDate(slotsRange.to)
      : true);

  const conflict = !invalidDate && !inPast && covered && overlapsAnySlot(start, end, slots!);
  const canSubmit =
    charger !== null && !invalidDate && !inPast && !conflict && !scheduleLoading && !submitting;

  const edit = <T,>(setter: (v: T) => void) => (value: T) => {
    setter(value);
    setSubmitError(null);
    setSuccess(null);
  };

  const status = (() => {
    if (!charger) return { tone: "hint", text: t("reservationForm.status.pickCharger") };
    if (invalidDate) return { tone: "error", text: t("reservationForm.status.invalidDate") };
    if (inPast) return { tone: "error", text: t("reservationForm.status.inPast") };
    if (scheduleLoading) return { tone: "hint", text: t("reservationForm.status.checking") };
    if (conflict) return { tone: "error", text: t("reservationForm.status.conflict") };
    if (!covered && slots !== null)
        return { tone: "hint", text: t("reservationForm.status.notCovered") };
    return { tone: "ok", text: t("reservationForm.status.free") };
  })();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit || !charger) return;
    setSubmitting(true);
    setSubmitError(null);
    setSuccess(null);
    try {
      await onSubmit({
        chargerId: charger.id,
        startTime: toApiDateTime(start),
        durationHours: duration,
      });
      setSuccess(t("reservationForm.success", {
        range: `${formatDateTime(start)}–${formatTime(end)}`,
      }));
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const today = toLocalDateInput(new Date());

  return (
    <form className="reservation-form" onSubmit={handleSubmit} noValidate>
      <div className="reservation-form__charger">
        <span className="field-label">{t("reservationForm.charger")}</span>
        <div className={`field-static${charger ? " field-static--set" : ""}`}>
          {charger ? `${charger.name} · ${charger.location}` : t("reservationForm.noCharger")}
        </div>
      </div>

      <div className="reservation-form__row">
        <div>
          <label className="field-label" htmlFor="rf-date">{t("reservationForm.date")}</label>
          <input
            id="rf-date"
            className="field"
            type="date"
            min={today}
            value={date}
            disabled={!charger}
            onChange={(e) => edit(setDate)(e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="rf-time">{t("reservationForm.start")}</label>
          <select
            id="rf-time"
            className="field"
            value={time}
            disabled={!charger}
            onChange={(e) => edit(setTime)(e.target.value)}
          >
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t} disabled={fromLocalInputs(date, t).getTime() < Date.now()}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className="field-label" id="rf-duration-label">{t("reservationForm.duration")}</span>
        <div className="reservation-form__durations" role="group" aria-labelledby="rf-duration-label">
          {DURATIONS.map((h) => (
            <button
              key={h}
              type="button"
              className={`pill${h === duration ? " pill--on" : ""}`}
              aria-pressed={h === duration}
              disabled={!charger}
              onClick={() => edit(setDuration)(h)}
            >
              {h} {t("common.hours")}
            </button>
          ))}
        </div>
      </div>

      <div className={`reservation-form__status reservation-form__status--${status.tone}`} role="status">
        {charger && !invalidDate && (
          <div>{formatDateTime(start)}–{formatTime(end)}</div>
        )}
        <strong>{status.text}</strong>
      </div>

      {submitError && <div className="reservation-form__error" role="alert">{submitError}</div>}
      {success && <div className="reservation-form__success" role="status">{success}</div>}

      <button type="submit" className="btn" disabled={!canSubmit}>
        {submitting ? t("reservationForm.submitting") : t("reservationForm.submit")}
      </button>
    </form>
  );
}