import styled from "styled-components";
import { Button } from "./Button";

export const OptionList = styled.ul`
  display: grid;
  gap: .5rem;
  list-style: none;
  padding: 0;
`;

export const OptionButton = styled(Button)`
  display: block;
  width: 100%;
  text-align: left;
`;
