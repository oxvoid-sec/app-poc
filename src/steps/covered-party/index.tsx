import { useCallback, type ReactNode } from "react";
import { Route, Routes } from "react-router-dom";
import { DraftRedirect, useDraftNavigation, useResumeStep } from "../../app/BrowserHistory";
import { Button, StepHeading } from "../../components";
import type { StepProps } from "../../types/step";
import type { StepState } from "../stepState";
import { CoveredPartyStoreProvider, type CoveredPartyValues, type EmployeeValues } from "./covered-party.store";
import { EmployeeForm, employeeValidation } from "./employee-form";
import { PartySelection, RelationshipSelection } from "./party-selection";

type Screen = CoveredPartyValues["screen"];

function getReachableScreen(screen: Screen, values: CoveredPartyValues, isLast: boolean): Screen {
  if (screen === "party" || !values.party) return "party";
  if (values.party === "company") return screen === "complete" && isLast ? "complete" : "party";
  if (screen === "relationship" || values.relationship !== "employee") return "relationship";
  if (screen === "complete" && (!isLast || !employeeValidation.safeParse(values.employee).success)) {
    return "employee";
  }
  return screen;
}

function CoveredPartyFlow({ step, state }: { step: StepProps; state: StepState<CoveredPartyValues> }) {
  const { initialValues, save, values } = state;
  const { party, relationship, employee } = values;
  const navigate = useDraftNavigation();
  const restore = useResumeStep();

  const saveEmployee = useCallback((employee: EmployeeValues) => {
    save({ screen: "employee", party, relationship, employee });
  }, [save, party, relationship]);

  function pathFor(screen: Screen) {
    return screen === "party" ? step.basePath : step.basePath + "/" + screen;
  }

  function goTo(screen: Screen, next = values, back = false) {
    // Keep the checkpoint and its answers in the same draft write.
    save({ ...next, screen });
    navigate(pathFor(screen), { back });
  }

  function goBackTo(screen: Screen) {
    goTo(screen, values, true);
  }

  function finish(next: CoveredPartyValues) {
    if (step.isLast) {
      goTo("complete", next);
    } else {
      save(next);
      step.onContinue();
    }
  }

  function routeElement(screen: Screen, element: ReactNode) {
    const reachable = getReachableScreen(screen, values, step.isLast);
    return reachable === screen ? element : <DraftRedirect to={pathFor(reachable)} />;
  }

  const resumeScreen = getReachableScreen(initialValues.screen, initialValues, step.isLast);

  return (
    <Routes>
      <Route index element={restore ? <DraftRedirect to={pathFor(resumeScreen)} /> : (
        <>
          <StepHeading>Partie couverte par la garantie</StepHeading>
          <PartySelection
            party={party}
            onBack={step.onBack}
            onChoose={(party) => save({ ...values, party, screen: "party" })}
            onSubmit={(party) => {
              const next = { ...values, party };
              if (party === "company") finish(next);
              else goTo("relationship", next);
            }}
          />
        </>
      )} />
      <Route path="relationship" element={routeElement("relationship", (
        <>
          <StepHeading>Quelle est votre relation avec le tiers ?</StepHeading>
          <RelationshipSelection
            relationship={relationship}
            onBack={() => goBackTo("party")}
            onChoose={(relationship) => {
              const next = { ...values, relationship };
              if (relationship === "employee") goTo("employee", next);
              else save({ ...next, screen: "relationship" });
            }}
          />
        </>
      ))} />
      <Route path="employee" element={routeElement("employee", (
        <>
          <StepHeading>Coordonnées de l’employé</StepHeading>
          <EmployeeForm
            initialValues={employee}
            onChange={saveEmployee}
            onSubmit={(employee) => finish({ ...values, employee })}
            onBack={() => goBackTo("relationship")}
            isLast={step.isLast}
          />
        </>
      ))} />
      <Route path="complete" element={routeElement("complete", (
        <>
          <StepHeading>Étape 4 terminée</StepHeading>
          <p>{party === "company"
            ? "Votre entreprise est la partie couverte."
            : "Les coordonnées de l’employé figurent dans le brouillon."}</p>
          <Button type="button" onClick={() => goBackTo(party === "company" ? "party" : "employee")}>Retour</Button>
        </>
      ))} />
      <Route path="*" element={<DraftRedirect to={step.basePath} />} />
    </Routes>
  );
}

export default function CoveredPartyStep(step: StepProps) {
  return (
    <CoveredPartyStoreProvider memory={step.memory}>
      {(state) => <CoveredPartyFlow step={step} state={state} />}
    </CoveredPartyStoreProvider>
  );
}
