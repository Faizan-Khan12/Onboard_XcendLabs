import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";

// Apply saved theme before first render to avoid flash
if (localStorage.getItem('cf-theme') === 'light') {
  document.documentElement.classList.add('light');
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
