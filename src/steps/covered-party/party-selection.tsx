import { useState } from "react";
import styled from "styled-components";
import {
  Alert,
  Button,
  FormActions,
  OptionButton,
  OptionList,
  PrimaryButton,
  RadioGroup,
  RadioLegend,
  RadioOption,
} from "../../components";
import { relationshipIds, relationships, type Party, type Relationship } from "./covered-party.store";

const RelationshipButton = styled(OptionButton)`
  &[aria-pressed="true"] {
    background: #e7f2ef;
  }
`;

interface PartySelectionProps {
  party: Party | null;
  onChoose: (party: Party) => void;
  onSubmit: (party: Party) => void;
  onBack?: () => void;
}

export function PartySelection({ party, onChoose, onSubmit, onBack }: PartySelectionProps) {
  const [missingParty, setMissingParty] = useState(false);

  return (
    <form noValidate onSubmit={(event) => {
      event.preventDefault();
      if (party) onSubmit(party);
      else setMissingParty(true);
    }}>
      <RadioGroup aria-describedby={missingParty ? "covered-party-error" : undefined}>
        <RadioLegend>Qui doit être couvert par la garantie ?</RadioLegend>
        <RadioOption
          name="covered-party"
          value="company"
          checked={party === "company"}
          required
          onChange={() => {
            setMissingParty(false);
            onChoose("company");
          }}
        >
          Mon entreprise
        </RadioOption>
        <RadioOption
          name="covered-party"
          value="third-party"
          checked={party === "third-party"}
          required
          onChange={() => {
            setMissingParty(false);
            onChoose("third-party");
          }}
        >
          Un tiers
        </RadioOption>
        {missingParty && <Alert id="covered-party-error">Choisissez votre entreprise ou un tiers.</Alert>}
      </RadioGroup>
      <FormActions>
        {onBack && <Button type="button" onClick={onBack}>Retour</Button>}
        <PrimaryButton>Suivant</PrimaryButton>
      </FormActions>
    </form>
  );
}

interface RelationshipSelectionProps {
  relationship: Relationship | null;
  onChoose: (relationship: Relationship) => void;
  onBack: () => void;
}

export function RelationshipSelection({ relationship, onChoose, onBack }: RelationshipSelectionProps) {
  return (
    <>
      <OptionList>
        {relationshipIds.map((id) => (
          <li key={id}>
            <RelationshipButton type="button" aria-pressed={relationship === id} onClick={() => onChoose(id)}>
              {relationships[id]}
            </RelationshipButton>
          </li>
        ))}
      </OptionList>
      {relationship && relationship !== "employee" && (
        <p role="status">La suite du parcours pour cette relation reste à définir dans le POC.</p>
      )}
      <Button type="button" onClick={onBack}>Retour</Button>
    </>
  );
}
