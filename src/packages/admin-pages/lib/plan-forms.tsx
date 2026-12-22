"use client";

import { type CreditPackView, type PlanVersionView, STORY_LENGTHS } from "../../billing/index";
import { ActionForm, type AdminAction } from "./action-form";
import { INPUT, LABEL } from "./styles";

export interface PlanActions {
  saveDraft: (planId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
  publish: (planId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
  preview: AdminAction;
  migrate: AdminAction;
  setCreditCost: AdminAction;
  saveCreditPack: AdminAction;
}

function NumberField({
  name,
  label,
  value,
  max,
}: {
  name: string;
  label: string;
  value: number;
  max?: number;
}) {
  return (
    <label className="block space-y-1">
      <span className={LABEL}>{label}</span>
      <input
        name={name}
        type="number"
        min={0}
        max={max}
        step={1}
        required
        defaultValue={value}
        className={INPUT}
      />
    </label>
  );
}

/** Edits the Plan's draft, starting from its latest version. Prices in MAD centimes. */
export function DraftForm({
  planId,
  base,
  action,
}: {
  planId: string;
  base: PlanVersionView;
  action: PlanActions["saveDraft"];
}) {
  return (
    <details>
      <summary className="cursor-pointer text-[14px] font-medium">
        {base.status === "draft" ? "Edit the draft" : "Start a draft from the latest version"}
      </summary>
      <ActionForm action={action.bind(null, planId)} submit="Save draft" className="mt-4">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <NumberField
            name="priceMonthlyMinor"
            label="Monthly (centimes)"
            value={base.priceMonthlyMinor}
          />
          <NumberField
            name="priceYearlyMinor"
            label="Yearly (centimes)"
            value={base.priceYearlyMinor}
          />
          <NumberField name="welcomeCredits" label="Welcome Credits" value={base.welcomeCredits} />
          <NumberField name="monthlyCredits" label="Monthly Credits" value={base.monthlyCredits} />
          <NumberField name="childProfileCap" label="Child Profiles" value={base.childProfileCap} />
          <NumberField
            name="printedBookPriceMinor"
            label="Printed Book (centimes)"
            value={base.printedBookPriceMinor}
          />
          <NumberField
            name="printedBookDiscountPercent"
            label="Printed Book discount %"
            value={base.printedBookDiscountPercent}
            max={100}
          />
        </div>
        <fieldset className="flex flex-wrap gap-4 text-[14px]">
          {(["hd", "narration", "cleanPdf"] as const).map((flag) => (
            <label key={flag} className="flex items-center gap-2">
              <input type="checkbox" name={flag} defaultChecked={base[flag]} /> {flag}
            </label>
          ))}
          {STORY_LENGTHS.map((length) => (
            <label key={length} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="storyLengths"
                value={length}
                defaultChecked={base.storyLengths.includes(length)}
              />{" "}
              {length}
            </label>
          ))}
        </fieldset>
      </ActionForm>
    </details>
  );
}

export function PublishForm({
  planId,
  action,
}: {
  planId: string;
  action: PlanActions["publish"];
}) {
  return (
    <ActionForm
      action={action.bind(null, planId)}
      submit="Publish the draft"
      confirm="Publish? New purchases and sign-ups use it; existing Accounts stay until migrated."
    />
  );
}

/** Picks Accounts by email and a published version; Preview first, then Migrate. */
export function MigrateForm({
  versions,
  preview,
  migrate,
}: {
  versions: PlanVersionView[];
  preview: AdminAction;
  migrate: AdminAction;
}) {
  if (versions.length === 0) return null;
  const fields = (
    <>
      <label className="block space-y-1">
        <span className={LABEL}>To version</span>
        <select name="planVersionId" className={INPUT}>
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              v{version.version} (#{version.id})
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className={LABEL}>Account emails, one per line</span>
        <textarea name="emails" required rows={3} className={`${INPUT} h-auto py-2`} />
      </label>
    </>
  );
  return (
    <details>
      <summary className="cursor-pointer text-[14px] font-medium">Migrate Accounts</summary>
      <p className="mt-2 text-[13px] text-muted-foreground">
        A higher price is emailed to the Parents and applies 30 days later; otherwise it is
        immediate.
      </p>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <ActionForm action={preview} submit="Preview">
          {fields}
        </ActionForm>
        <ActionForm action={migrate} submit="Migrate" confirm="Migrate these Accounts?">
          {fields}
        </ActionForm>
      </div>
    </details>
  );
}

export function CreditCostForm({
  cost,
  action,
}: {
  cost: { action: string; credits: number };
  action: AdminAction;
}) {
  return (
    <ActionForm action={action} submit="Save">
      <input type="hidden" name="action" value={cost.action} />
      <NumberField name="credits" label={cost.action} value={cost.credits} />
    </ActionForm>
  );
}

/** Edits a Credit Pack, or adds one when none is given. */
export function CreditPackForm({ pack, action }: { pack?: CreditPackView; action: AdminAction }) {
  return (
    <ActionForm action={action} submit={pack ? "Save pack" : "Add pack"}>
      <div className="grid items-end gap-3 sm:grid-cols-4">
        <label className="block space-y-1">
          <span className={LABEL}>Id</span>
          <input
            name="id"
            required
            defaultValue={pack?.id}
            readOnly={pack !== undefined}
            pattern="[a-z0-9-]+"
            className={INPUT}
          />
        </label>
        <NumberField name="credits" label="Credits" value={pack?.credits ?? 0} />
        <NumberField name="priceMinor" label="Price (centimes)" value={pack?.priceMinor ?? 0} />
        <label className="flex h-10 items-center gap-2 text-[14px]">
          <input type="checkbox" name="active" defaultChecked={pack?.active ?? true} /> On sale
        </label>
      </div>
    </ActionForm>
  );
}
