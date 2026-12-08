import { useEffect, useState } from "react";
import { Alert, Button, PrimaryButton, StepHeading } from "../../components";
import { guaranteeDescriptions } from "../../labels/guarantee-descriptions";
import type { StepProps } from "../../types/step";
import { readGuaranteeSelection, type GuaranteeSelection } from "../guarantee-type/guarantee-type.store";

export default function GuaranteeInformationStep({ readInput, onBack, onContinue }: StepProps) {
  const [selection, setSelection] = useState<GuaranteeSelection | null>();

  useEffect(() => {
    let active = true;
    void readGuaranteeSelection(readInput).then(
      (savedSelection) => { if (active) setSelection(savedSelection); },
      () => { if (active) setSelection(null); },
    );
    return () => { active = false; };
  }, [readInput]);

  return (
    <>
      {onBack && <Button type="button" onClick={onBack}>Retour</Button>}
      {selection === undefined && <p role="status">Chargement du choix…</p>}
      {selection === null && <Alert>La garantie sélectionnée est introuvable. Revenez au catalogue.</Alert>}
      {selection && (
        <>
          <StepHeading>{selection.label}</StepHeading>
          <p>{guaranteeDescriptions.get(selection.id) ?? "La description de cette garantie n’est pas encore disponible."}</p>
          <PrimaryButton type="button" onClick={onContinue}>Suivant</PrimaryButton>
        </>
      )}
    </>
  );
}
