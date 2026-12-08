import type { ComponentProps, ReactNode } from "react";
import styled from "styled-components";
import { flexRow, panel } from "../styles/shared";

export const RadioGroup = styled.fieldset`
  ${panel}
  margin: 0 0 1rem;
`;

export const RadioLegend = styled.legend`
  font-weight: 600;
`;

const RadioLabel = styled.label`
  ${flexRow}
  align-items: center;
`;

type RadioOptionProps = Omit<ComponentProps<"input">, "children" | "type"> & {
  children: ReactNode;
};

export function RadioOption({ children, ...props }: RadioOptionProps) {
  return (
    <RadioLabel>
      <input {...props} type="radio" />
      {children}
    </RadioLabel>
  );
}
