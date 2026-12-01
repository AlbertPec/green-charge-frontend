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
} from "@/utils/reservation/reservationGroups";
import { t } from "@/i18n";

const TABS: ReservationTab[] = ["upcoming", "past", "cancelled"];

interface Props {
  reservations: Reservation[] | null;
  loading: boolean;
  error: string | null;
  /** Must reject on failure so the component can display the error. */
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

  if (loading && !reservations) return <p role="status">{t("myReservations.loading")}</p>;

  if (error && !reservations) {
    return (
      <div className="my-reservations__message" role="alert">
        {t("myReservations.error")}
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry}>
            {t("common.retry")}
          </button>
        )}
      </div>
    );
  }

  const groups = groupReservations(reservations ?? [], now);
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
      <div className="my-reservations__tabs" role="group" aria-label={t("myReservations.filterLabel")}>
        {TABS.map((tabId) => (
          <button
            key={tabId}
            type="button"
            className={`pill${tabId === tab ? " pill--on" : ""}`}
            aria-pressed={tabId === tab}
            onClick={() => changeTab(tabId)}
          >
            {t(`myReservations.tabs.${tabId}`)} ({groups[tabId].length})
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="my-reservations__message">{t(`myReservations.empty.${tab}`)}</p>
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
                    {inProgress && <span className="reservation-item__badge">{t("myReservations.inProgress")}</span>}
                    {durationHours(r)} {t("common.hours")} <span aria-hidden="true">{open ? "▴" : "▾"}</span>
                  </span>
                </button>

                {open && (
                  <div id={`reservation-${r.id}`} className="reservation-item__details">
                    <dl className="reservation-item__facts">
                      <div><dt>{t("myReservations.facts.charger")}</dt><dd>{r.chargerName}</dd></div>
                      <div><dt>{t("myReservations.facts.term")}</dt><dd>{formatRange(r)}</dd></div>
                      <div><dt>{t("myReservations.facts.duration")}</dt><dd>{durationHours(r)} {t("common.hours")}</dd></div>
                      <div><dt>{t("myReservations.facts.created")}</dt><dd>{formatDateTime(r.createdAt)}</dd></div>
                      {r.cancelledAt && (
                        <div><dt>{t("myReservations.facts.cancelled")}</dt><dd>{formatDateTime(r.cancelledAt)}</dd></div>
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
                        {t("myReservations.cancel")}
                      </button>
                    )}

                    {cancellable && confirmId === r.id && (
                      <div className="reservation-item__confirm" role="group" aria-label={t("myReservations.confirmGroup")}>
                        <span>{t("myReservations.confirmQuestion")}</span>
                        <button
                          type="button"
                          className="btn btn--danger"
                          disabled={cancelling}
                          onClick={() => confirmCancel(r.id)}
                        >
                          {cancelling ? t("myReservations.cancelling") : t("myReservations.confirmYes")}
                        </button>
                        <button type="button" className="pill" disabled={cancelling} onClick={() => setConfirmId(null)}>
                          {t("myReservations.confirmNo")}
                        </button>
                      </div>
                    )}

                    {inProgress && (
                      <p className="my-reservations__note">
                        {t("myReservations.notCancellable")}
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