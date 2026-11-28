import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource/noto-nastaliq-urdu/arabic-700.css";
import "./index.css";
import App from "./App";
import { queryClient } from "./lib/api";
import { PrefsProvider } from "./context/prefs";
import { ToastProvider } from "./context/toast";
import { AuthProvider } from "./context/auth";
import { CompareProvider } from "./context/compare";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <PrefsProvider>
          <ToastProvider>
            <AuthProvider>
              <CompareProvider>
                <App />
              </CompareProvider>
            </AuthProvider>
          </ToastProvider>
        </PrefsProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
