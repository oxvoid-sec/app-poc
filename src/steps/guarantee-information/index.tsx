import { useEffect, useState } from "react";
import { Alert, Button, PrimaryButton, StepHeading } from "../../components";
import type { StepProps } from "../../types/step";
import { readGuaranteeSelection, type GuaranteeSelection } from "../guarantee-type/guarantee-type.store";

const guaranteeDescriptions = new Map([
  [
    "performance-bond",
    "Cette garantie protège le bénéficiaire si l’entreprise ne respecte pas ses obligations contractuelles. Elle est notamment utilisée lorsque le contrat porte sur des travaux de construction.",
  ],
  [
    "advance-payment",
    "Cette garantie couvre le remboursement d’un acompte versé à un fournisseur si les biens ou services prévus au contrat ne sont pas fournis.",
  ],
  [
    "payment-guarantee",
    "Cette garantie protège le fournisseur si son client ne règle pas les biens livrés ou les services fournis. Le montant couvert est indiqué dans la garantie.",
  ],
  [
    "public-procurement-be",
    "Cette garantie est destinée à un marché public en Belgique. Elle peut couvrir les engagements de l’entreprise envers le pouvoir adjudicateur, selon les conditions prévues pour le marché.",
  ],
  [
    "public-procurement-abroad",
    "Cette garantie est destinée à un marché public à l’étranger. Elle peut couvrir les engagements de l’entreprise auprès de l’organisme public qui attribue le marché, selon les conditions de celui-ci.",
  ],
]);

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
