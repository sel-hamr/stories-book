"use client";

import type { OverrideFeatures } from "../../billing/index";
import type { AccountRecord } from "../../identity/accounts";
import { ActionForm, type AdminAction } from "./action-form";
import { CARD, H2, INPUT, LABEL } from "./styles";

/** Server actions taking the Account id first. */
export interface AccountActions {
  gift: (accountId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
  override: (accountId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
  ban: (accountId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
  setAdmin: (accountId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
  remove: (accountId: string, ...args: Parameters<AdminAction>) => ReturnType<AdminAction>;
}

function Reason({ required = true }: { required?: boolean }) {
  return (
    <label className="block space-y-1">
      <span className={LABEL}>Reason{required ? "" : " (optional)"}</span>
      <input name="reason" required={required} maxLength={500} className={INPUT} />
    </label>
  );
}

export function AccountActionsPanel({
  accountId,
  account,
  override,
  actions,
  self,
}: {
  accountId: string;
  account: AccountRecord;
  override: { features: OverrideFeatures; reason: string } | null;
  actions: AccountActions;
  self: boolean;
}) {
  const bind = (action: AccountActions[keyof AccountActions]) => action.bind(null, accountId);
  const features = override?.features ?? {};
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={CARD}>
        <h3 className={H2}>Gift Credits</h3>
        <p className="mt-1 text-[13px] text-muted-foreground">Pack Credits: never reset.</p>
        <ActionForm action={bind(actions.gift)} submit="Gift" className="mt-4">
          <label className="block space-y-1">
            <span className={LABEL}>Credits</span>
            <input name="credits" type="number" min={1} step={1} required className={INPUT} />
          </label>
          <Reason />
        </ActionForm>
      </section>
      <section className={CARD}>
        <h3 className={H2}>Override</h3>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Leave a field empty to follow the Plan Version. All empty removes the Override.
        </p>
        <ActionForm action={bind(actions.override)} submit="Save Override" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className={LABEL}>Child Profile cap</span>
              <input
                name="childProfileCap"
                type="number"
                min={0}
                defaultValue={features.childProfileCap}
                className={INPUT}
              />
            </label>
            <label className="block space-y-1">
              <span className={LABEL}>Printed Book discount %</span>
              <input
                name="printedBookDiscountPercent"
                type="number"
                min={0}
                max={100}
                defaultValue={features.printedBookDiscountPercent}
                className={INPUT}
              />
            </label>
            {(["hd", "narration", "cleanPdf"] as const).map((flag) => (
              <label key={flag} className="block space-y-1">
                <span className={LABEL}>{flag}</span>
                <select
                  name={flag}
                  defaultValue={features[flag] === undefined ? "" : String(features[flag])}
                  className={INPUT}
                >
                  <option value="">Plan</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </label>
            ))}
          </div>
          <Reason />
        </ActionForm>
      </section>
      {!self && (
        <section className={CARD}>
          <h3 className={H2}>{account.banned ? "Lift the ban" : "Ban"}</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Blocks sign-in and suspends the Subscription. Nothing is deleted or refunded.
          </p>
          <ActionForm
            action={bind(actions.ban)}
            submit={account.banned ? "Unban" : "Ban"}
            danger={!account.banned}
            className="mt-4"
          >
            <input type="hidden" name="banned" value={account.banned ? "false" : "true"} />
            <Reason required={!account.banned} />
          </ActionForm>
        </section>
      )}
      {!self && (
        <section className={CARD}>
          <h3 className={H2}>Admin</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {account.admin ? "Has every admin power." : "A Parent only."}
          </p>
          <ActionForm
            action={bind(actions.setAdmin)}
            submit={account.admin ? "Revoke admin" : "Grant admin"}
            className="mt-4"
          >
            <input type="hidden" name="admin" value={account.admin ? "false" : "true"} />
          </ActionForm>
        </section>
      )}
      {!self && (
        <section className={`${CARD} lg:col-span-2`}>
          <h3 className={H2}>Delete the Account</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Deletes everything it owns: Child Profiles, Stories, Avatars, files, Credits. Consents
            and payment records stay.
          </p>
          <ActionForm
            action={bind(actions.remove)}
            submit="Delete for good"
            danger
            confirm="Delete this Account and everything it owns? This can't be undone."
            className="mt-4 max-w-lg"
          >
            <Reason />
          </ActionForm>
        </section>
      )}
    </div>
  );
}
