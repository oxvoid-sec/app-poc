import { Fragment, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import styled from "styled-components";
import { useApiRequest } from "../../helpers/ApiProvider";
import { DraftRedirect, useDraftNavigation, useResumeStep } from "../../app/BrowserHistory";
import { Alert, Button, OptionButton, OptionList, StepHeading } from "../../components";
import type { StepProps } from "../../types/step";
import type { StepState } from "../stepState";
import { fetchCatalog, getCatalogList, type Catalog, type CatalogEntry } from "./catalog";
import { GuaranteeTypeStoreProvider, type GuaranteeTypeValues } from "./guarantee-type.store";

const Description = styled.small`
  display: block;
`;

function CatalogOptions({ items, onChoose }: {
  items: CatalogEntry[];
  onChoose: (entry: CatalogEntry) => void;
}) {
  return (
    <OptionList>
      {items.map((entry) => (
        <li key={entry.id}>
          <OptionButton type="button" onClick={() => onChoose(entry)}>
            <strong>{entry.label}</strong>
            {entry.description && <Description>{entry.description}</Description>}
          </OptionButton>
        </li>
      ))}
    </OptionList>
  );
}

function readListPath(pathname: string, listsPath: string) {
  if (!pathname.startsWith(listsPath + "/")) return [];
  try {
    // Decode each ID individually, so an encoded slash stays part of that ID.
    return pathname.slice(listsPath.length + 1).split("/").map(decodeURIComponent);
  } catch {
    return [];
  }
}

type CatalogPickerProps = Pick<StepProps, "basePath" | "onContinue"> & {
  state: StepState<GuaranteeTypeValues>;
};

function CatalogRoutes({ catalog, basePath, state, onContinue }: CatalogPickerProps & { catalog: Catalog }) {
  const location = useLocation();
  const navigate = useDraftNavigation();
  const restore = useResumeStep();
  const { initialValues, save, values } = state;
  const [savedPath] = useState(() => getCatalogList(catalog, initialValues.path)?.path ?? []);
  const listsPath = basePath + "/lists";
  const currentList = getCatalogList(catalog, readListPath(location.pathname, listsPath));
  const sections = catalog.filter(({ items }) => items.length > 0);

  useEffect(() => {
    // The catalogue can change between visits. Keep the nearest list that still exists.
    if (savedPath.length !== initialValues.path.length) save({ ...initialValues, path: savedPath });
  }, [savedPath, initialValues, save]);

  function pathFor(path: string[]) {
    return path.length ? listsPath + "/" + path.map(encodeURIComponent).join("/") : basePath;
  }

  function showList(path: string[], back = false) {
    save({ ...values, path });
    navigate(pathFor(path), { back });
  }

  function choose(entry: CatalogEntry, parentPath: string[]) {
    if (entry.children?.length) {
      showList([...parentPath, entry.id]);
      return;
    }

    save({
      path: parentPath.length > 1 ? parentPath : [],
      selection: { id: entry.id, label: entry.label, documentsRequired: entry.documentsRequired },
    });
    onContinue();
  }

  const currentListPath = pathFor(currentList?.path ?? []);

  return (
    <Routes>
      <Route index element={restore ? <DraftRedirect to={pathFor(savedPath)} /> : (
        <>
          <StepHeading>De quelle garantie bancaire avez-vous besoin ?</StepHeading>
          {sections.map(({ id, label, items }) => (
            <section key={id}>
              <h3>{label}</h3>
              <CatalogOptions items={items} onChoose={(entry) => choose(entry, [id])} />
            </section>
          ))}
          {sections.length === 0 && <p role="status">Aucune garantie bancaire disponible.</p>}
        </>
      )} />
      <Route path="lists/*" element={currentList && location.pathname === currentListPath ? (
        <Fragment key={currentListPath}>
          <StepHeading>{currentList.title}</StepHeading>
          <Button type="button" onClick={() => {
            const { path } = currentList;
            // A section belongs to the catalogue index, with no route of its own.
            showList(path.length > 2 ? path.slice(0, -1) : [], true);
          }}>Retour</Button>
          <CatalogOptions items={currentList.items} onChoose={(entry) => choose(entry, currentList.path)} />
        </Fragment>
      ) : <DraftRedirect to={currentListPath} />} />
      <Route path="*" element={<DraftRedirect to={basePath} />} />
    </Routes>
  );
}

function CatalogPicker(props: CatalogPickerProps) {
  const request = useApiRequest();
  const [requestNumber, setRequestNumber] = useState(0);
  const [catalog, setCatalog] = useState<Catalog | "failed">();

  useEffect(() => {
    const controller = new AbortController();
    void fetchCatalog(request, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setCatalog(data); },
      () => { if (!controller.signal.aborted) setCatalog("failed"); },
    );
    return () => controller.abort();
  }, [request, requestNumber]);

  if (catalog === "failed") {
    return (
      <>
        <h2>Choisir une garantie bancaire</h2>
        <Alert>Impossible de charger le catalogue des garanties.</Alert>
        <Button type="button" onClick={() => {
          setCatalog(undefined);
          setRequestNumber((number) => number + 1);
        }}>Réessayer</Button>
      </>
    );
  }

  if (!catalog) return <p role="status">Chargement du catalogue des garanties…</p>;

  return <CatalogRoutes {...props} catalog={catalog} />;
}

export default function GuaranteeTypeStep({ basePath, memory, onContinue }: StepProps) {
  return (
    <GuaranteeTypeStoreProvider memory={memory}>
      {(state) => <CatalogPicker state={state} basePath={basePath} onContinue={onContinue} />}
    </GuaranteeTypeStoreProvider>
  );
}
