import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { startAnalyticsIfAllowed } from "./consent";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root element not found in index.html");

startAnalyticsIfAllowed();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
