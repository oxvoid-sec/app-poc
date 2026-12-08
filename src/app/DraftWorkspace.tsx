import { Suspense, useState } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { BrowserHistory, getInitialRoute, useDraftNavigation } from "./BrowserHistory";
import type { DraftSession } from "./draftStorage";
import { steps, type RegisteredStep } from "./stepRegistry";
import { StepItem, StepList, StepPanel } from "../styles/app";

interface StepPageProps {
  draft: DraftSession;
  index: number;
}

function StepPage({ draft, index }: StepPageProps) {
  const step = steps[index];
  const [memory] = useState(() => draft.memory(step.id));
  const [readInput] = useState(() => step.inputFrom ? draft.memory(step.inputFrom).read : undefined);
  const [completed, setCompleted] = useState(false);
  const navigate = useDraftNavigation();
  const previous = steps[index - 1];
  const next = steps[index + 1];

  function goTo(target: RegisteredStep, back = false) {
    navigate("/" + target.id, { resumeStep: target.hasSubRoutes, back });
  }

  return (
    <StepPanel onChangeCapture={() => { if (completed) setCompleted(false); }}>
      <nav aria-label="Étapes du brouillon">
        <StepList>
          {steps.map(({ id, label }) => (
            <StepItem key={id} aria-current={id === step.id ? "step" : undefined}>{label}</StepItem>
          ))}
        </StepList>
      </nav>
      <Suspense fallback={<p role="status">Chargement de l’étape…</p>}>
        <step.Screen
          draftId={draft.id}
          basePath={"/" + step.id}
          memory={memory}
          readInput={readInput}
          isLast={!next}
          onBack={previous ? () => goTo(previous, true) : undefined}
          onContinue={() => next ? goTo(next) : setCompleted(true)}
        />
      </Suspense>
      {completed && <p role="status">Étape validée.</p>}
    </StepPanel>
  );
}

export function DraftWorkspace({ draft }: { draft: DraftSession }) {
  const [initialRoute] = useState(() => getInitialRoute(draft));

  return (
    <MemoryRouter initialEntries={[{ pathname: initialRoute.pathname, state: { resumeStep: initialRoute.resumeStep } }]}>
      <BrowserHistory draft={draft} initialRoute={initialRoute}>
        <Routes>
          {steps.map(({ id, hasSubRoutes }, index) => (
            <Route
              key={id}
              path={hasSubRoutes ? "/" + id + "/*" : "/" + id}
              element={<StepPage key={id} draft={draft} index={index} />}
            />
          ))}
        </Routes>
      </BrowserHistory>
    </MemoryRouter>
  );
}
