import { useEffect, useState } from "react";
import { I18n } from "@bnppf/marvin-js";
import { BankGuarantees } from "./app";
import { getTranslations } from "./labels";

type InitializationStatus = "loading" | "ready" | "failed";

export const Application = () => {
  const [status, setStatus] = useState<InitializationStatus>("loading");

  useEffect(() => {
    let active = true;

    async function initializeTranslations() {
      try {
        const translations = await getTranslations();
        if (!active) return;

        I18n.init({ translations });
        setStatus("ready");
      } catch {
        if (active) setStatus("failed");
      }
    }

    void initializeTranslations();
    return () => { active = false; };
  }, []);

  if (status === "loading") {
    return <p lang="fr" role="status">Chargement des traductions…</p>;
  }

  if (status === "failed") {
    return <p lang="fr" role="alert">Impossible de charger les traductions.</p>;
  }

  const mount = document.getElementById(import.meta.env.VITE_PACKAGE_NAME);
  const apiPrefix = mount?.dataset.apiPrefix || import.meta.env.VITE_API_PREFIX || "/";

  return <BankGuarantees apiPrefix={apiPrefix} />;
};
