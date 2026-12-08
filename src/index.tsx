import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createGlobalStyle } from "styled-components";
import { BankGuarantees } from "./app";

const GlobalStyle = createGlobalStyle`
  :root {
    font: 1rem/1.5 system-ui, sans-serif;
    color: #172f2b;
    background: #f3f6f5;
  }
`;

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Élément racine introuvable");

createRoot(rootElement).render(
  <StrictMode>
    <GlobalStyle />
    <main>
      <BankGuarantees apiPrefix="/api" />
    </main>
  </StrictMode>,
);
