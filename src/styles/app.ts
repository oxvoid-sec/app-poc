import styled from "styled-components";
import { accent, flexRow, panel } from "./shared";

export const Page = styled.section`
  width: min(100% - 2rem, 42rem);
  margin: clamp(1.5rem, 7vw, 5rem) auto;
`;

export const PageTitle = styled.h1`
  font-size: clamp(1.6rem, 5vw, 2.4rem);
  line-height: 1.15;
`;

export const StepPanel = styled.section`
  ${panel}
`;

export const StepList = styled.ol`
  ${flexRow}
  margin: 0;
  padding-inline-start: 1.4rem;
  column-gap: 2rem;
`;

export const StepItem = styled.li`
  &[aria-current="step"] {
    color: ${accent};
    font-weight: 700;
  }
`;
