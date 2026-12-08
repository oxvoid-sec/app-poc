import { lazy, type ComponentType } from "react";
import type { StepProps } from "../types/step";

export interface RegisteredStep {
  id: string;
  label: string;
  Screen: ComponentType<StepProps>;
  inputFrom?: string;
  hasSubRoutes?: boolean;
}

export const steps: readonly [RegisteredStep, ...RegisteredStep[]] = [
  {
    id: "guarantee-type",
    label: "Choix de la garantie",
    Screen: lazy(() => import("../steps/guarantee-type")),
    hasSubRoutes: true,
  },
  {
    id: "guarantee-information",
    label: "Présentation",
    Screen: lazy(() => import("../steps/guarantee-information")),
    inputFrom: "guarantee-type",
  },
  {
    id: "documents",
    label: "Documents",
    Screen: lazy(() => import("../steps/documents")),
    inputFrom: "guarantee-type",
  },
  {
    id: "covered-party",
    label: "Partie couverte",
    Screen: lazy(() => import("../steps/covered-party")),
    hasSubRoutes: true,
  },
];
