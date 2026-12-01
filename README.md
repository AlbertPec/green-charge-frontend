# GreenCharge Frontend

GreenCharge is a web application for electric vehicle users. It displays the UK's upcoming electricity mix, recommends the cleanest charging window, and lets users view chargers and manage reservations.

- **Backend:** [green-charge-backend](https://github.com/AlbertPec/green-charge-backend)

## Features

- Displays energy-mix pie charts for today, tomorrow, and the day after tomorrow.
- Shows the percentage share of individual energy sources and the total clean-energy share.
- Calculates an optimal charging window from 1 to 6 hours.
- Lists chargers and occupied reservation slots.
- Creates and cancels reservations.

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

## Tech stack

- React 19
- TypeScript
- Vite
- Chart.js
- FullCalendar
- Jest

## Getting started

### Prerequisites

- Node.js LTS
- npm
- The GreenCharge backend API

API database, environment, and server setup is documented in the [backend repository README](https://github.com/AlbertPec/green-charge-backend#readme).

### 1. Install dependencies

From the frontend repository root:

```powershell
npm install
```

### 2. Configure the API URL

Create `.env.local` in the project root:

```dotenv
VITE_ENERGY_ANALYSIS_API_BASE_URL=http://localhost:8080
```

`VITE_ENERGY_ANALYSIS_API_BASE_URL` must be the base URL of the running backend API.

### 3. Start the frontend

```powershell
npm run dev
```

Vite serves the application at the URL shown in the terminal, normally `http://localhost:5173`.

## Build and test

Create a production build:

```powershell
npm run build
```

Run the test suite:

```powershell
npm test
```
