import { useEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

export function useAutosave<Values extends FieldValues>(
  subscribe: UseFormReturn<Values>["subscribe"],
  save: (values: Values) => void,
) {
  useEffect(() => subscribe({
    formState: { values: true },
    callback: ({ type, values }) => {
      if (type === "change") save(values);
    },
  }), [save, subscribe]);
}
