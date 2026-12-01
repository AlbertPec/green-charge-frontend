import { useState } from "react";
import type { Reservation } from "@/types/charger";
import { formatDateTime, formatDay, formatTime } from "@/utils/dateFormat";
import { getErrorMessage } from "@/utils/errorMessages";
import {
  durationHours,
  groupReservations,
  isCancellable,
  isInProgress,
  type ReservationTab,
} from "@/utils/reservationGroups";

const TABS: { id: ReservationTab; label: string; empty: string }[] = [
  { id: "upcoming", label: "Nadchodzące", empty: "Nie masz nadchodzących rezerwacji." },
  { id: "past", label: "Minione", empty: "Brak minionych rezerwacji." },
  { id: "cancelled", label: "Anulowane", empty: "Brak anulowanych rezerwacji." },
];

interface Props {
  reservations: Reservation[] | null;
  loading: boolean;
  error: string | null;
  /** Ma rzucić błąd przy niepowodzeniu: komponent sam pokaże komunikat. */
  onCancel: (reservationId: number) => Promise<unknown>;
  onRetry?: () => void;
  now?: Date;
}

function formatRange(r: Reservation): string {
  const sameDay = formatDay(r.startTime) === formatDay(r.endTime);
  return `${formatDateTime(r.startTime)}–${sameDay ? formatTime(r.endTime) : formatDateTime(r.endTime)}`;
}

export function MyReservations({
  reservations,
  loading,
  error,
  onCancel,
  onRetry,
  now = new Date(),
}: Props) {
  const [tab, setTab] = useState<ReservationTab>("upcoming");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  if (loading && !reservations) return <p role="status">Ładowanie rezerwacji…</p>;

  if (error && !reservations) {
    return (
      <div className="my-reservations__message" role="alert">
        Nie udało się pobrać rezerwacji.
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry}>
            Spróbuj ponownie
          </button>
        )}
      </div>
    );
  }

  const groups = groupReservations(reservations ?? [], now);
  const current = TABS.find((t) => t.id === tab)!;
  const items = groups[tab];

  const resetTransient = () => {
    setConfirmId(null);
    setCancelError(null);
  };

  const changeTab = (next: ReservationTab) => {
    setTab(next);
    setExpandedId(null);
    resetTransient();
  };

  const toggle = (id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
    resetTransient();
  };

  async function confirmCancel(id: number) {
    setCancellingId(id);
    setCancelError(null);
    try {
      await onCancel(id);
      setExpandedId(null);
      setConfirmId(null);
    } catch (err) {
      setCancelError(getErrorMessage(err));
      setConfirmId(null);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="my-reservations" aria-busy={loading}>
      <div className="my-reservations__tabs" role="group" aria-label="Filtr rezerwacji">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`pill${t.id === tab ? " pill--on" : ""}`}
            aria-pressed={t.id === tab}
            onClick={() => changeTab(t.id)}
          >
            {t.label} ({groups[t.id].length})
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="my-reservations__message">{current.empty}</p>
      ) : (
        <ul className="my-reservations__list">
          {items.map((r) => {
            const open = expandedId === r.id;
            const inProgress = isInProgress(r, now);
            const cancellable = isCancellable(r, now);
            const cancelling = cancellingId === r.id;

            return (
              <li key={r.id} className={`reservation-item${open ? " reservation-item--open" : ""}`}>
                <button
                  type="button"
                  className="reservation-item__header"
                  aria-expanded={open}
                  aria-controls={`reservation-${r.id}`}
                  onClick={() => toggle(r.id)}
                >
                  <span>
                    <strong>{r.chargerName}</strong> · {formatRange(r)}
                  </span>
                  <span className="reservation-item__meta">
                    {inProgress && <span className="reservation-item__badge">Trwa</span>}
                    {durationHours(r)} h <span aria-hidden="true">{open ? "▴" : "▾"}</span>
                  </span>
                </button>

                {open && (
                  <div id={`reservation-${r.id}`} className="reservation-item__details">
                    <dl className="reservation-item__facts">
                      <div><dt>Ładowarka</dt><dd>{r.chargerName}</dd></div>
                      <div><dt>Termin</dt><dd>{formatRange(r)}</dd></div>
                      <div><dt>Czas trwania</dt><dd>{durationHours(r)} h</dd></div>
                      <div><dt>Utworzono</dt><dd>{formatDateTime(r.createdAt)}</dd></div>
                      {r.cancelledAt && (
                        <div><dt>Anulowano</dt><dd>{formatDateTime(r.cancelledAt)}</dd></div>
                      )}
                    </dl>

                    {cancelError && expandedId === r.id && (
                      <div className="my-reservations__error" role="alert">{cancelError}</div>
                    )}

                    {cancellable && confirmId !== r.id && (
                      <button
                        type="button"
                        className="btn btn--danger"
                        disabled={cancelling}
                        onClick={() => setConfirmId(r.id)}
                      >
                        Anuluj rezerwację
                      </button>
                    )}

                    {cancellable && confirmId === r.id && (
                      <div className="reservation-item__confirm" role="group" aria-label="Potwierdzenie anulowania">
                        <span>Na pewno anulować tę rezerwację?</span>
                        <button
                          type="button"
                          className="btn btn--danger"
                          disabled={cancelling}
                          onClick={() => confirmCancel(r.id)}
                        >
                          {cancelling ? "Anuluję…" : "Tak, anuluj"}
                        </button>
                        <button type="button" className="pill" disabled={cancelling} onClick={() => setConfirmId(null)}>
                          Nie
                        </button>
                      </div>
                    )}

                    {inProgress && (
                      <p className="my-reservations__note">
                        Rezerwacji, która już się rozpoczęła, nie można anulować.
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}