import styled from "styled-components";
import { flexRow } from "../styles/shared";

export const FieldsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  column-gap: 1rem;
`;

export const FormActions = styled.div`
  ${flexRow}
  margin-top: 1rem;
`;
