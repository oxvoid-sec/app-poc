export interface StepMemory {
  read(): Promise<unknown>;
  write(values: unknown): Promise<void>;
}

export interface StepProps {
  draftId: string;
  basePath: string;
  memory: StepMemory;
  readInput?: StepMemory["read"];
  onBack?: () => void;
  onContinue: () => void;
  isLast: boolean;
}
