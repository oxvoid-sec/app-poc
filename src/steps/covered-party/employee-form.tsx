import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Field, FieldsRow, FormActions, Input, PrimaryButton } from "../../components";
import { useAutosave } from "../useAutosave";
import { employeeValuesSchema, type EmployeeValues } from "./covered-party.store";

export const employeeValidation = employeeValuesSchema.extend({
  firstName: z.string().trim().min(1, "Indiquez le prénom de l’employé."),
  lastName: z.string().trim().min(1, "Indiquez le nom de l’employé."),
  country: z.string().trim().min(1, "Indiquez le pays."),
  street: z.string().trim().min(1, "Indiquez la rue."),
  streetNumber: z.string().trim().min(1, "Indiquez le numéro."),
  unit: z.string().trim(),
  postalCode: z.string().trim().min(1, "Indiquez le code postal."),
  city: z.string().trim().min(1, "Indiquez la localité."),
});

interface EmployeeFormProps {
  initialValues: EmployeeValues;
  onChange: (values: EmployeeValues) => void;
  onSubmit: (values: EmployeeValues) => void;
  onBack: () => void;
  isLast: boolean;
}

export function EmployeeForm({ initialValues, onChange, onSubmit, onBack, isLast }: EmployeeFormProps) {
  const form = useForm({ defaultValues: initialValues, resolver: zodResolver(employeeValidation) });
  const { errors } = form.formState;
  useAutosave(form.subscribe, onChange);

  return (
    <form noValidate autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
      <FieldsRow>
        <Field id="employee-first-name" label="Prénom" error={errors.firstName?.message}>
          {(props) => <Input {...form.register("firstName")} {...props} required />}
        </Field>
        <Field id="employee-last-name" label="Nom" error={errors.lastName?.message}>
          {(props) => <Input {...form.register("lastName")} {...props} required />}
        </Field>
      </FieldsRow>
      <Field id="employee-country" label="Pays" error={errors.country?.message}>
        {(props) => <Input {...form.register("country")} {...props} list="employee-country-suggestions" required />}
      </Field>
      <datalist id="employee-country-suggestions">
        <option value="Belgique" />
        <option value="France" />
        <option value="Luxembourg" />
        <option value="Pays-Bas" />
      </datalist>
      <Field id="employee-street" label="Rue" error={errors.street?.message}>
        {(props) => <Input {...form.register("street")} {...props} required />}
      </Field>
      <FieldsRow>
        <Field id="employee-street-number" label="Numéro" error={errors.streetNumber?.message}>
          {(props) => <Input {...form.register("streetNumber")} {...props} required />}
        </Field>
        <Field id="employee-unit" label="Boîte (facultatif)" error={errors.unit?.message}>
          {(props) => <Input {...form.register("unit")} {...props} />}
        </Field>
      </FieldsRow>
      <FieldsRow>
        <Field id="employee-postal-code" label="Code postal" error={errors.postalCode?.message}>
          {(props) => <Input {...form.register("postalCode")} {...props} required />}
        </Field>
        <Field id="employee-city" label="Localité" error={errors.city?.message}>
          {(props) => <Input {...form.register("city")} {...props} required />}
        </Field>
      </FieldsRow>
      <FormActions>
        <Button type="button" onClick={onBack}>Retour</Button>
        <PrimaryButton>{isLast ? "Valider l’étape" : "Suivant"}</PrimaryButton>
      </FormActions>
    </form>
  );
}
