import { useEffect, useState } from "react";
import { useApiRequest } from "../../helpers/ApiProvider";
import { Alert, Button, StepHeading } from "../../components";
import type { StepProps } from "../../types/step";
import { fetchCatalog, findGuarantee } from "../guarantee-type/catalog";
import { readGuaranteeSelection } from "../guarantee-type/guarantee-type.store";
import { DocumentsForm } from "./documents-form";
import { DocumentsStoreProvider } from "./documents.store";

interface DocumentRequirements {
  guaranteeTypeId: string;
  required: boolean;
}

export default function DocumentsStep({ draftId, memory, readInput, onBack, onContinue }: StepProps) {
  const request = useApiRequest();
  const [requirements, setRequirements] = useState<DocumentRequirements | "failed">();

  useEffect(() => {
    const controller = new AbortController();

    async function readRequirements() {
      const selection = await readGuaranteeSelection(readInput);
      if (!selection) throw new Error("Garantie introuvable");
      if (selection.documentsRequired !== undefined) {
        return { guaranteeTypeId: selection.id, required: selection.documentsRequired };
      }

      // Drafts from before Step 3 stored just the guarantee identifier and label.
      const catalog = await fetchCatalog(request, controller.signal);
      const entry = findGuarantee(catalog, selection.id);
      if (!entry || entry.documentsRequired === undefined) throw new Error("Règle de dépôt introuvable");
      return { guaranteeTypeId: selection.id, required: entry.documentsRequired };
    }

    void readRequirements().then(
      (rule) => { if (!controller.signal.aborted) setRequirements(rule); },
      () => { if (!controller.signal.aborted) setRequirements("failed"); },
    );
    return () => controller.abort();
  }, [readInput, request]);

  return (
    <>
      <StepHeading>Documents justificatifs</StepHeading>
      {requirements === undefined && <p role="status">Chargement des pièces à fournir…</p>}
      {requirements === "failed" && (
        <>
          <Alert>Impossible de déterminer les pièces à fournir pour cette garantie.</Alert>
          {onBack && <Button type="button" onClick={onBack}>Retour</Button>}
        </>
      )}
      {requirements && requirements !== "failed" && (
        <DocumentsStoreProvider memory={memory}>
          {(state) => (
            <DocumentsForm
              scope={{ draftId, guaranteeTypeId: requirements.guaranteeTypeId }}
              required={requirements.required}
              state={state}
              onBack={onBack}
              onContinue={onContinue}
            />
          )}
        </DocumentsStoreProvider>
      )}
    </>
  );
}
