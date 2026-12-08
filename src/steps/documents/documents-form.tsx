import { useState, type FormEvent } from "react";
import styled from "styled-components";
import { Alert, Button, FormActions, Input, PrimaryButton } from "../../components";
import type { StepProps } from "../../types/step";
import type { StepState } from "../stepState";
import { DOCUMENT_TYPES, type DocumentScope } from "./documents.api";
import type { DocumentsValues } from "./documents.store";
import { useDocumentUploads } from "./useDocumentUploads";

const UploadArea = styled.div`
  padding: 1rem;
  border: 1px dashed #718a85;
  border-radius: .4rem;
`;

interface DocumentsFormProps extends Pick<StepProps, "onBack" | "onContinue"> {
  scope: DocumentScope;
  required: boolean;
  state: StepState<DocumentsValues>;
}

export function DocumentsForm({ scope, required, state, onBack, onContinue }: DocumentsFormProps) {
  const {
    documents, busy, listStatus, fileErrors, removeError, failedUploads,
    retryList, pickFiles, remove, retryUpload, dismissUpload, canContinue,
  } = useDocumentUploads(scope, state);
  const [attemptedContinue, setAttemptedContinue] = useState(false);
  const transferDisabled = busy || listStatus !== "ready";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canContinue(required)) onContinue();
    else setAttemptedContinue(true);
  }

  return (
    <form onSubmit={submit}>
      <p>{required
        ? "Au moins un document doit être envoyé pour continuer."
        : "Les documents sont facultatifs. Vous pouvez continuer sans en ajouter."}</p>
      <UploadArea
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          pickFiles(event.dataTransfer.files);
        }}
      >
        <label htmlFor="supporting-documents">Ajouter des documents</label>
        <p id="document-formats">Glissez ou sélectionnez des fichiers PDF, JPEG ou PNG de 10 Mo maximum chacun.</p>
        <Input
          id="supporting-documents"
          type="file"
          multiple
          aria-describedby="document-formats"
          accept={DOCUMENT_TYPES.join(",")}
          disabled={transferDisabled}
          onChange={(event) => {
            pickFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
      </UploadArea>

      {listStatus === "loading" && <p role="status">Vérification des documents…</p>}
      {listStatus === "failed" && (
        <>
          <Alert>Impossible de vérifier les documents envoyés.</Alert>
          <Button type="button" onClick={retryList}>Réessayer la vérification</Button>
        </>
      )}
      {busy && <p role="status">Traitement des documents en cours…</p>}
      {fileErrors.map((error, index) => <Alert key={index}>{error}</Alert>)}
      {removeError && <Alert>{removeError}</Alert>}
      {failedUploads.length > 0 && (
        <ul aria-label="Envois en échec">
          {failedUploads.map((attempt) => (
            <li key={attempt.id}>
              <Alert>Impossible d’envoyer « {attempt.file.name} ».</Alert>
              <Button type="button" disabled={transferDisabled} onClick={() => retryUpload(attempt)}>
                Réessayer
              </Button>{" "}
              <Button type="button" disabled={busy} onClick={() => dismissUpload(attempt.id)}>
                Retirer
              </Button>
            </li>
          ))}
        </ul>
      )}
      {documents.length > 0 && (
        <ul aria-label={listStatus === "ready" ? "Documents envoyés" : "Documents du brouillon local"}>
          {documents.map((document) => (
            <li key={document.id}>
              {document.name}{" "}
              <Button
                type="button"
                aria-label={`Retirer ${document.name}`}
                disabled={transferDisabled}
                onClick={() => remove(document)}
              >Retirer</Button>
            </li>
          ))}
        </ul>
      )}
      {required && attemptedContinue && listStatus === "ready" && documents.length === 0 && (
        <Alert>Ajoutez au moins un document et attendez la confirmation de son envoi.</Alert>
      )}
      <FormActions>
        {onBack && <Button type="button" disabled={busy} onClick={onBack}>Retour</Button>}
        <PrimaryButton disabled={busy || listStatus === "loading" || (required && listStatus === "failed")}>
          Suivant
        </PrimaryButton>
      </FormActions>
    </form>
  );
}
