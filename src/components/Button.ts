import styled from "styled-components";
import { accent, borderedControl } from "../styles/shared";

export const Button = styled.button`
  ${borderedControl}
  background: #fff;
  color: inherit;
  cursor: pointer;
`;

export const PrimaryButton = styled(Button).attrs(({ type }) => ({ type: type ?? "submit" }))`
  border-color: ${accent};
  background: ${accent};
  color: #fff;
`;
