import { css } from "styled-components";

export const accent = "#145545";

export const panel = css`
  box-sizing: border-box;
  min-width: 0;
  padding: clamp(1rem, 4vw, 1.5rem);
  border: 1px solid #c8d6d3;
  border-radius: .75rem;
  background: #fff;
`;

export const flexRow = css`
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: .75rem;
`;

export const borderedControl = css`
  box-sizing: border-box;
  max-width: 100%;
  font: inherit;
  padding: .5rem .75rem;
  border: 1px solid #718a85;
  border-radius: .4rem;
`;
