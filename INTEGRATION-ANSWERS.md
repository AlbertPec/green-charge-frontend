# Green Charge — odpowiedzi integracyjne

Dokument opisuje wyłącznie kod z `green-charge-frontend` i `green-charge-backend`.
Wskazania „aktualnie” odnoszą się do stanu tych repozytoriów podczas przygotowania dokumentu.

## 1. Istniejący frontend: ładowarki i rezerwacje

Istniejące typy są w [`src/types/charger.ts`](./src/types/charger.ts):

```ts
export type UtcLocalDateTime = string;

export interface Charger {
  id: number;
  name: string;
  location: string;
  powerKw: number;
}

export interface ChargerScheduleSlot {
  startTime: UtcLocalDateTime;
  endTime: UtcLocalDateTime;
  mine: boolean;
}

export type ReservationStatus = "ACTIVE" | "CANCELLED";

export interface Reservation {
  id: number;
  chargerId: number;
  chargerName: string;
  startTime: UtcLocalDateTime;
  endTime: UtcLocalDateTime;
  status: ReservationStatus;
  createdAt: UtcLocalDateTime;
  cancelledAt: UtcLocalDateTime | null;
}

export interface CreateReservationRequest {
  chargerId: number;
  startTime: UtcLocalDateTime;
  durationHours: number;
}
```

Funkcje API znajdują się w [`src/api/chargerApi.ts`](./src/api/chargerApi.ts):

```ts
getChargers(signal?: AbortSignal): Promise<Charger[]>
getChargerSchedule(
  chargerId: number,
  from: UtcLocalDateTime,
  to: UtcLocalDateTime,
  signal?: AbortSignal
): Promise<ChargerScheduleSlot[]>
getReservations(signal?: AbortSignal): Promise<Reservation[]>
createReservation(request: CreateReservationRequest): Promise<Reservation>
cancelReservation(reservationId: number): Promise<void>
```

Hooki korzystające z tych funkcji:

- [`src/hooks/useChargers.ts`](./src/hooks/useChargers.ts) — `{ data, loading, error }`
- [`src/hooks/useChargerSchedule.ts`](./src/hooks/useChargerSchedule.ts) — argumenty `(chargerId, from, to)`, zwraca `{ data, loading, error }`; `chargerId` może być `null`.
- [`src/hooks/useReservations.ts`](./src/hooks/useReservations.ts) — `{ data, loading, error, refetch }`
- [`src/hooks/useReservationActions.ts`](./src/hooks/useReservationActions.ts) — `{ createReservation, cancelReservation, loading, error }`; błędy są ustawiane w stanie hooka i ponownie rzucane.

Wspólny klient HTTP jest w [`src/api/httpClient.ts`](./src/api/httpClient.ts). Dla nieudanej odpowiedzi odrzuca żądanie z komunikatem `HTTP error <status>`; aktualnie nie odczytuje JSON-a błędu backendu.

## 2. Stack frontendu

- React 19, TypeScript 5 i Vite 7 — zależności w [`package.json`](./package.json).
- Dane pobierane są własnymi hookami opartymi o `useState` / `useEffect`; projekt nie ma React Query ani SWR.
- Stylowanie: zwykły globalny CSS w [`src/styles/global.css`](./src/styles/global.css), importowany przez aplikację. W zależnościach nie ma Tailwind CSS, MUI ani CSS Modules.
- Testy: Jest, `ts-jest`, `jest-environment-jsdom` oraz React Testing Library. Polecenie: `npm test`; konfiguracja: [`jest.config.ts`](./jest.config.ts). Zależności i skrypt są w [`package.json`](./package.json).

## 3. Kontrakt API ładowarek i rezerwacji

### Endpointy

| Metoda i ścieżka | Odpowiedź / dane | Uwagi |
|---|---|---|
| `GET /api/chargers` | `Charger[]` | Nie wymaga `X-User-Id`. |
| `GET /api/chargers/{id}/schedule?from={from}&to={to}` | `ChargerScheduleSlot[]` | Zajęte przedziały w zakresie `[from, to)`; `X-User-Id` jest opcjonalny. Bez niego `mine` jest `false`. |
| `GET /api/reservations` | `Reservation[]` | Wymaga nagłówka `X-User-Id`; zwraca rezerwacje danego użytkownika, także anulowane. |
| `POST /api/reservations` | `Reservation` (HTTP `201 Created`) | Wymaga `X-User-Id` i JSON-a `CreateReservationRequest`. |
| `DELETE /api/reservations/{id}` | pusta odpowiedź (HTTP `204 No Content`) | Wymaga `X-User-Id`; anuluje rezerwację tego użytkownika. |

Przykładowy payload tworzenia rezerwacji:

```json
{
  "chargerId": 1,
  "startTime": "2026-11-29T14:30:00",
  "durationHours": 2
}
```

Przykładowa odpowiedź ładowarki:

```json
{
  "id": 1,
  "name": "Charger name",
  "location": "Location",
  "powerKw": 22
}
```

Przykładowa odpowiedź rezerwacji:

```json
{
  "id": 1,
  "chargerId": 1,
  "chargerName": "Charger name",
  "startTime": "2026-11-29T14:30:00",
  "endTime": "2026-11-29T16:30:00",
  "status": "ACTIVE",
  "createdAt": "2026-11-28T10:15:00",
  "cancelledAt": null
}
```

Przykładowy slot z harmonogramu:

```json
{
  "startTime": "2026-11-29T14:30:00",
  "endTime": "2026-11-29T16:30:00",
  "mine": false
}
```

### Format czasu i identyfikacja użytkownika

Rezerwacje i harmonogram używają czasu UTC jako `LocalDateTime` serializowanego **bez offsetu i bez `Z`**, np. `2026-11-29T14:30:00`. Ten format obowiązuje zarówno w JSON-ie, jak i parametrach `from` / `to`. Potwierdzają go DTO backendu i typ `UtcLocalDateTime` w frontendzie. Nie należy utożsamiać tego z formatowaniem `Z` używanym w osobnym helperze energii.

Frontend generuje UUID przez `crypto.randomUUID()`, zapisuje go w `localStorage` pod kluczem `green-charge-user-id` i wysyła jako `X-User-Id` dla harmonogramu oraz endpointów rezerwacji. Backend wymaga tego nagłówka dla `GET` i `POST /api/reservations`; harmonogram przyjmuje go opcjonalnie.

### Konflikt terminu i odpowiedź błędów

Kod domenowy określa konflikt nakładającego się terminu jako:

- HTTP `409 Conflict`,
- `code`: `RESERVATION_OVERLAP`,
- `message`: `The charger is already reserved in the selected time`.

Inny konflikt, anulowanie rezerwacji, która już się rozpoczęła, ma kod `RESERVATION_NOT_CANCELLABLE` i również jest zadeklarowany jako HTTP 409. Reguły niepoprawnego czasu lub długości rezerwacji zwracają wyjątki z kodami walidacyjnymi (np. `INVALID_DURATION`, `START_NOT_ON_SLOT_BOUNDARY`, `START_IN_PAST`) przeznaczone dla HTTP 400.

**Ważna rozbieżność w aktualnym backendzie:** wyjątki dziedziczą po `ApiException` i przechowują status oraz kod, a [`ReservationConflictException.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/exception/ReservationConflictException.java) definiuje 409 i powyższy komunikat. Jednak [`GlobalExceptionHandler.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/common/error/GlobalExceptionHandler.java) nie ma handlera dla `ApiException`; wyjątek trafia więc do ogólnego `@ExceptionHandler(Exception.class)`, który zwraca HTTP 500 z komunikatem `Unexpected error occured.` i strukturą `{ timestamp, status, message }`. W konsekwencji deklarowane 409 / `{ timestamp, status, code, message }` nie jest obecnie odpowiedzią HTTP, na której frontend może polegać.

Backend ma docelowy typ [`ApiError.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/common/error/ApiError.java) o polach `{ timestamp, status, code, message }`, ale aktualny handler go nie używa dla `ApiException`. Ponadto frontendowy klient HTTP nie parsuje body błędu — konflikt jest aktualnie widoczny jako `HTTP error 409` (gdy backend faktycznie zwróci 409), a nie jako `code` / `message`.

### Główne źródła kontraktu w backendzie

- [`ChargerController.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/api/ChargerController.java)
- [`ReservationController.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/api/ReservationController.java)
- DTO: [`ChargerDto.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/api/dto/ChargerDto.java), [`ScheduleSlotDto.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/api/dto/ScheduleSlotDto.java), [`ReservationDto.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/api/dto/ReservationDto.java), [`CreateReservationRequestDto.java`](../green-charge-backend/src/main/java/io/github/albertpec/greencharge/charger/api/dto/CreateReservationRequestDto.java)
