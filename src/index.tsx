import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import App from "./App";
import { AuthProvider } from "./Context/AuthContext";
import { SettingsProvider } from "./Context/SettingsContext";
import { registerServiceWorker } from "./pwa/registerServiceWorker";
import { captureInstallPrompt } from "./pwa/install";
import "./assets/styles/layout.css";
import "./assets/styles/theme.css";
// آخر حاجة: توحيد الشكل في كل الصفحات
import "./assets/styles/ui.css";
import "./assets/styles/pages.css";

// PWA: التثبيت على الشاشة الرئيسية + الإشعارات
captureInstallPrompt();
registerServiceWorker();

const root = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SettingsProvider>
          <App />
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
    <ToastContainer rtl position="top-center" autoClose={3000} newestOnTop closeButton={false} />
  </React.StrictMode>,
);
