import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Dashboard from "@/components/Dashboard";
import { t } from "@/i18n";
import "@/styles/global.css";

document.title = t("app.title");
document.querySelector<HTMLMetaElement>('meta[name="description"]')
  ?.setAttribute("content", t("app.description"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Dashboard />
  </StrictMode>
);
