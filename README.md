# GreenCharge Frontend

GreenCharge is a web application for electric vehicle users. It displays the UK's upcoming electricity mix, recommends the cleanest charging window, and lets users view chargers and manage reservations.

- **Backend:** [green-charge-backend](https://github.com/AlbertPec/green-charge-backend)
- **Runtime:** Node.js and a modern web browser

## Available functionalities

### Required

- **Energy mix:** pie charts show the average share of each electricity source and the clean-energy percentage for today, tomorrow, and the day after tomorrow.
- **Optimal charging window:** choose a charging duration from 1 to 6 hours and view the recommended window alongside the half-hourly clean-energy forecast.
- **Chargers:** browse chargers, select a charger, and see its availability and occupied slots for the displayed week.
- **Reservations:** create reservations and view upcoming, past, and cancelled bookings; cancel eligible reservations.

### Additional

- **Forecast timeline:** compare half-hourly clean-energy share over the next 48 hours and highlight the recommended charging window.


## Architecture and implementation decisions

- **React 19 + TypeScript SPA built with Vite:** A component-based single-page application provides fast, interactive views while TypeScript adds compile-time safety and Vite supplies the development and build toolchain.
- **Chart.js with `react-chartjs-2`:** These libraries render accessible pie charts for the average daily fuel mix and make the clean-energy percentage easy to compare.
- **FullCalendar week view:** FullCalendar provides navigation and a half-hour slot grid for viewing reservations and charger availability across a selected week.
- **Browser-generated `X-User-Id`:** A random identity is stored in local storage and sent with reservation requests, allowing reservations to remain associated with the browser without a login system.
- **Shared HTTP client:** API calls use one implementation for the base URL, JSON handling, error conversion, and the 3-minute timeout, keeping network behavior consistent across features.
- **React hooks for API state:** Feature hooks separate data fetching from UI components and expose loading, error, and data states so each view can render a clear status.

## Screenshots

### Energy mix

![Energy mix dashboard](assets/energy_mix.png)

### Charging window

![Recommended charging window](assets/charging_window.png)

### Reservation calendar

![Reservation calendar](assets/reservation_calendar.png)

### Reservation form

![Reservation form](assets/reservation_form.png)

### Reservation list

![Reservation list](assets/reservation_list.png)

## Technology stack

- React 19 and TypeScript
- Vite
- Chart.js with `react-chartjs-2`
- FullCalendar
- Jest, React Testing Library, and `ts-jest`

## Getting started

### Prerequisites

- **Node.js LTS** and npm
- **GreenCharge backend API** running and reachable by the browser

Follow the [backend README](https://github.com/AlbertPec/green-charge-backend#readme) to prepare its PostgreSQL database, configure environment variables, and start the API. The backend allows the frontend origin through `CORS_ALLOWED_ORIGINS`; the default local Vite origin is `http://localhost:5173`.

### 1. Install dependencies

From the frontend repository root:

```powershell
npm install
```

### 2. Configure the API URL

Create `.env.local` in the project root and set the base URL of the running backend:

```dotenv
VITE_ENERGY_ANALYSIS_API_BASE_URL=http://localhost:8080
```

The variable is read by Vite when it starts or builds the app. Restart the dev server after changing it. Do not include an endpoint path such as `/energy/mix` in the base URL.

### 3. Run the frontend

```powershell
npm run dev
```

Vite prints the local URL in the terminal, normally `http://localhost:5173`.

## Configuration

| Variable | Description | Local example |
| --- | --- | --- |
| `VITE_ENERGY_ANALYSIS_API_BASE_URL` | Base URL of the GreenCharge backend API | `http://localhost:8080` |

Vite only exposes environment variables prefixed with `VITE_` to client code. These values are included in the browser bundle, so do not put secrets in frontend environment variables.

All API requests wait up to **3 minutes** for a response. If the request exceeds that limit, the frontend reports a timeout error.

## Running locally

Start the backend first, then run the frontend from the repository root:

```powershell
npm install
npm run dev
```

To serve a production build locally, build the app and start Vite's preview server:

```powershell
npm run build
npm run preview
```

## Testing

The frontend test suite uses Jest, jsdom, and React Testing Library. It covers API request construction and errors, energy chart and charging timeline rendering, reservation forms and calendars, data hooks, and date and reservation utilities.

Run the tests with:

```powershell
npm test
```

Run Jest in watch mode during development with:

```powershell
npm run test:watch
```

Create a production build and run the TypeScript checks with:

```powershell
npm run build
```

## Test coverage

The suite uses Jest and React Testing Library to verify behavior that can regress in the browser: API URL construction, request headers and parameters, HTTP errors, loading states, charging recommendations, chart and timeline rendering, reservation forms and calendars, retry behavior, and date/reservation utilities. Tests use mocked API responses and hooks so they remain fast and do not require a running backend.

This coverage focuses on request contracts and user-facing state transitions, because incorrect endpoints or headers can lose data or isolate browser reservations, while loading and error states affect whether users understand long server responses or failed actions. Rendering and utility tests protect the calculations and interactions that determine the displayed charging window and reservation availability.

## Backend API

The frontend uses the backend endpoints below. Request and response formats, validation rules, and database setup are described in the [backend README](https://github.com/AlbertPec/green-charge-backend#readme).

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/energy/mix` | Daily energy mix for today and the next two days |
| `GET` | `/energy/forecast` | Half-hourly clean-energy forecast for the next 48 hours |
| `GET` | `/energy/optimal-charging-window?windowHours={1-6}` | Recommended charging window |
| `GET` | `/chargers` | List chargers |
| `GET` | `/chargers/{id}/schedule?from=...&to=...` | Charger schedule; sends `X-User-Id` |
| `GET` | `/reservations` | List the current browser identity's reservations; sends `X-User-Id` |
| `POST` | `/reservations` | Create a reservation; sends `X-User-Id` |
| `DELETE` | `/reservations/{id}` | Cancel a reservation; sends `X-User-Id` |
