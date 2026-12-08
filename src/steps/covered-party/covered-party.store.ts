import { z } from "zod";
import { createStepState } from "../stepState";

export const relationships = {
  branch: "Succursale",
  "majority-owned-subsidiary": "Filiale à participation majoritaire",
  "minority-owned-subsidiary": "Filiale à participation minoritaire",
  "sister-company": "Société sœur",
  "joint-venture": "Coentreprise (joint venture)",
  employee: "Employé",
  other: "Autre relation",
} as const;

export type Relationship = keyof typeof relationships;
export const relationshipIds = Object.keys(relationships) as Relationship[];

export const employeeValuesSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  country: z.string(),
  street: z.string(),
  streetNumber: z.string(),
  unit: z.string(),
  postalCode: z.string(),
  city: z.string(),
});

const coveredPartyValuesSchema = z.object({
  screen: z.enum(["party", "relationship", "employee", "complete"]),
  party: z.enum(["company", "third-party"]).nullable(),
  relationship: z.enum(relationshipIds).nullable(),
  employee: employeeValuesSchema,
});

export type EmployeeValues = z.infer<typeof employeeValuesSchema>;
export type CoveredPartyValues = z.infer<typeof coveredPartyValuesSchema>;
export type Party = NonNullable<CoveredPartyValues["party"]>;

export const CoveredPartyStoreProvider = createStepState("covered-party", coveredPartyValuesSchema, {
  screen: "party",
  party: null,
  relationship: null,
  employee: {
    firstName: "",
    lastName: "",
    country: "",
    street: "",
    streetNumber: "",
    unit: "",
    postalCode: "",
    city: "",
  },
});
