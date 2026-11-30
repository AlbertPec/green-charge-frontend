# Codibly Task – Frontend

## Energy Analysis App

Web application presenting data on the UK's energy mix and suggesting the optimal charging window based on clean energy availability.

### Features

- Displays three pie charts representing the energy mix:
  - Today
  - Tomorrow
  - Day after tomorrow
- Each chart shows the percentage share of individual energy sources.
- Displays the total share of clean energy for each day.
- Allows the user to select a charging duration between 1 and 6 hours.
- Calculates and presents:
  - Recommended charging start and end date/time.
  - Average clean energy percentage during the selected charging window.

## Tech Stack

- React 19
- TypeScript
- Vite

## Requirements

- Node.js (recommended: LTS version)
- npm

## Environment Variables

The application requires the following environment variable:

```
VITE_ENERGY_ANALYSIS_API_BASE_URL
```

This variable should contain the base URL of the backend API.
For local development, create a `.env.local` file in the project root and set this variable.

Backend repository: ```https://github.com/AlbertPec/Codibly_task```
