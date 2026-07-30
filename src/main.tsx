/**
 * Initializes and renders the Memory Gardens application.
 *
 * Serves as the application's entry point by loading global styles,
 * creating the React root, and rendering the top-level {@link App}
 * component into the application's root DOM element.
 *
 * @packageDocumentation
*/

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
