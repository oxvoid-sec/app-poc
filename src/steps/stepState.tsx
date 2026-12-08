import { configureStore, createAction, type UnknownAction } from "@reduxjs/toolkit";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { z } from "zod";
import { Alert } from "../components";
import type { StepMemory } from "../types/step";

function createStore<Values>(name: string, initialValues: Values, memory: StepMemory) {
  const valuesChanged = createAction<Values>(`${name}/valuesChanged`);
  const saveFailed = createAction<boolean>(`${name}/saveFailed`);
  const initial = { values: initialValues, saveFailed: false };
  const store = configureStore({
    reducer(state = initial, action: UnknownAction) {
      if (valuesChanged.match(action)) return { ...state, values: action.payload };
      if (saveFailed.match(action)) return { ...state, saveFailed: action.payload };
      return state;
    },
    devTools: false,
  });
  let revision = 0;

  return {
    store,
    save(values: Values) {
      const current = ++revision;
      store.dispatch(valuesChanged(values));

      function settle(failed: boolean) {
        if (current === revision) store.dispatch(saveFailed(failed));
      }

      void memory.write(values).then(() => settle(false), () => settle(true));
    },
  };
}

export interface StepState<Values> {
  initialValues: Values;
  values: Values;
  save(values: Values): void;
}

export function createStepState<Values extends object>(name: string, schema: z.ZodType<Values>, defaults: Values) {
  type Runtime = ReturnType<typeof createStore<Values>>;

  function Loaded({ runtime, children }: { runtime: Runtime; children: (state: StepState<Values>) => ReactNode }) {
    const { store, save } = runtime;
    const [initialValues] = useState(() => store.getState().values);
    const { values, saveFailed } = useSyncExternalStore(store.subscribe, store.getState);

    return (
      <>
        {saveFailed && <Alert>La dernière sauvegarde locale de cette étape a échoué.</Alert>}
        {children({ initialValues, values, save })}
      </>
    );
  }

  return function StepStateProvider({ memory, children }: {
    memory: StepMemory;
    children: (state: StepState<Values>) => ReactNode;
  }) {
    const [loaded, setLoaded] = useState<{ runtime: Runtime; reset: boolean } | "failed">();

    useEffect(() => {
      let active = true;
      void memory.read().then((raw) => {
        if (!active) return;
        // Fill in fields added since an earlier version of this form was saved.
        const values = raw && typeof raw === "object" && !Array.isArray(raw)
          ? { ...defaults, ...raw }
          : raw;
        const parsed = schema.safeParse(values);
        const runtime = createStore(name, parsed.success ? parsed.data : defaults, memory);
        setLoaded({ runtime, reset: raw !== undefined && !parsed.success });
      }, () => {
        if (active) setLoaded("failed");
      });
      return () => { active = false; };
    }, [memory]);

    if (loaded === "failed") return <Alert>Impossible d’ouvrir les données de cette étape.</Alert>;
    if (!loaded) return <p role="status">Restauration de l’étape…</p>;
    return (
      <>
        {loaded.reset && <p role="status">Le brouillon de cette étape doit être complété à nouveau.</p>}
        <Loaded runtime={loaded.runtime}>{children}</Loaded>
      </>
    );
  };
}
