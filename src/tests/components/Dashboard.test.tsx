import { render, screen } from "@testing-library/react";
import Dashboard from "@/components/Dashboard";

let mockAverageState: any;

jest.mock("@/hooks/useAverageEnergySources", () => ({
  useAverageEnergySources: () => mockAverageState,
}));

jest.mock("@/components/charts/EnergyMixPieChart", () => ({
  EnergyMixPieChart: ({ title }: any) => <div data-testid="energy-mix">{title}</div>,
}));

jest.mock("@/components/forms/ChargingWindowLength", () => ({
  ChargingWindowLength: () => <div>Charging recommendation form</div>,
}));

jest.mock("@/components/reservation/ReservationsSection", () => ({
  __esModule: true,
  default: () => <div>Charger reservations</div>,
}));

describe("planned Dashboard coverage", () => {
  beforeEach(() => {
    mockAverageState = { data: null, loading: false, error: null };
  });

  test("renders the energy forecast, recommendation, and reservation sections", () => {
    mockAverageState = {
      loading: false,
      error: null,
      data: {
        today: { date: "2026-12-01", avgFuelShare: [], cleanEnergyPercentage: 10 },
        tomorrow: { date: "2026-12-02", avgFuelShare: [], cleanEnergyPercentage: 20 },
        afterTomorrow: { date: "2026-12-03", avgFuelShare: [], cleanEnergyPercentage: 30 },
      },
    };
    render(<Dashboard />);
    expect(screen.getByText("Energy mix forecast")).toBeTruthy();
    expect(screen.getByText("Charging recommendation")).toBeTruthy();
    expect(screen.getByText("Charger reservations")).toBeTruthy();
    expect(screen.getByText("Charging recommendation form")).toBeTruthy();
  });

  test("shows the dashboard forecast loading state", () => {
    mockAverageState = { data: null, loading: true, error: null };
    render(<Dashboard />);
    const loadingStatus = screen.getByRole("status");
    expect(loadingStatus).toHaveTextContent("Loading energy mix data...");
    expect(loadingStatus).toHaveClass("loading-status");
  });

  test("shows the dashboard forecast error state", () => {
    mockAverageState = { data: null, loading: false, error: "HTTP 500" };
    render(<Dashboard />);
    expect(screen.getByText("Error: HTTP 500")).toBeTruthy();
  });

  test("renders today, tomorrow, and day-after-tomorrow labels", () => {
    mockAverageState = {
      loading: false,
      error: null,
      data: {
        today: { date: "2026-12-01", avgFuelShare: [], cleanEnergyPercentage: 10 },
        tomorrow: { date: "2026-12-02", avgFuelShare: [], cleanEnergyPercentage: 20 },
        afterTomorrow: { date: "2026-12-03", avgFuelShare: [], cleanEnergyPercentage: 30 },
      },
    };
    render(<Dashboard />);
    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Tomorrow")).toBeTruthy();
    expect(screen.getByText("Day after tomorrow")).toBeTruthy();
  });
});
