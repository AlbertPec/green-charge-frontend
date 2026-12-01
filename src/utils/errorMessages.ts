import { ApiError } from "@/api/apiError";

const MESSAGES: Record<string, string> = {
  RESERVATION_OVERLAP:
    "Ten termin jest już zajęty. Kalendarz został odświeżony, wybierz inną godzinę.",
  RESERVATION_NOT_CANCELLABLE:
    "Rezerwacji, która już się rozpoczęła, nie można anulować.",
  START_IN_PAST: "Termin rezerwacji nie może zaczynać się w przeszłości.",
  INVALID_DURATION: "Rezerwacja musi trwać od 1 do 6 godzin.",
  START_NOT_ON_SLOT_BOUNDARY: "Start musi wypadać o pełnej lub wpół do godziny.",
};

export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code && MESSAGES[err.code]) return MESSAGES[err.code];
    if (err.status >= 500) return "Serwer jest chwilowo niedostępny. Spróbuj za chwilę.";
  }
  if (err instanceof TypeError) return "Brak połączenia z serwerem. Sprawdź internet.";
  return "Coś poszło nie tak. Spróbuj ponownie.";
}