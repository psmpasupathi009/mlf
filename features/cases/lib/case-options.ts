/** Office-added case register dropdown value (see CaseOption model). */
export type CaseOptionDto = {
  id: string;
  kind: "case_type" | "case_stage";
  value: string;
  label: string;
  caseType: string | null;
};

/** Group heading for office-added case types in the type dropdown. */
export const CUSTOM_CASE_TYPE_GROUP = "Added by office";
