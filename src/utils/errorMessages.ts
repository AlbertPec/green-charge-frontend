import { ApiError } from "@/api/apiError";
import { t, type TranslationKey } from "@/i18n";

const ERROR_KEYS: Record<string, TranslationKey> = {
  RESERVATION_OVERLAP: "errors.RESERVATION_OVERLAP",
  RESERVATION_NOT_CANCELLABLE: "errors.RESERVATION_NOT_CANCELLABLE",
  START_IN_PAST: "errors.START_IN_PAST",
  INVALID_DURATION: "errors.INVALID_DURATION",
  START_NOT_ON_SLOT_BOUNDARY: "errors.START_NOT_ON_SLOT_BOUNDARY",
  API_BASE_URL_MISSING: "errors.API_BASE_URL_MISSING",
};

export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code && ERROR_KEYS[err.code]) return t(ERROR_KEYS[err.code]);
    if (err.status >= 500) return t("errors.server");
  }
  if (err instanceof TypeError) return t("errors.network");
  return t("errors.unknown");
}