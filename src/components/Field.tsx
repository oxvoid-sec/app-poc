import type { ReactNode } from "react";
import styled, { css } from "styled-components";
import { Alert } from "./Alert";

const FieldContainer = styled.div`
  margin-bottom: 1rem;
`;

const Label = styled.label`
  display: block;
  font-weight: 600;
`;

const message = css`
  margin: .25rem 0 0;
  font-size: .9rem;
`;

const Hint = styled.p`
  ${message}
  color: #435b56;
`;

const FieldError = styled(Alert)`
  ${message}
`;

interface ControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (props: ControlProps) => ReactNode;
}

export function Field({ id, label, error, hint, children }: FieldProps) {
  const hintId = hint ? id + "-hint" : undefined;
  const errorId = error ? id + "-error" : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <FieldContainer>
      <Label htmlFor={id}>{label}</Label>
      {hint && <Hint id={hintId}>{hint}</Hint>}
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </FieldContainer>
  );
}
