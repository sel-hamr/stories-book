"use client";

import type { CreditPackView, PlanVersionView, PlanView } from "../../billing/index";
import { AdminFrame } from "./admin-frame";
import {
  CreditCostForm,
  CreditPackForm,
  DraftForm,
  MigrateForm,
  type PlanActions,
  PublishForm,
} from "./plan-forms";
import { CARD, H2, mad, TABLE, when } from "./styles";

function Versions({ versions }: { versions: PlanVersionView[] }) {
  return (
    <table className={TABLE}>
      <thead>
        <tr>
          <th>Version</th>
          <th>Status</th>
          <th>Monthly</th>
          <th>Yearly</th>
          <th>Credits</th>
          <th>Children</th>
          <th>Features</th>
        </tr>
      </thead>
      <tbody>
        {versions.map((version) => (
          <tr key={version.id}>
            <td>
              v{version.version} <span className="text-muted-foreground">#{version.id}</span>
            </td>
            <td>
              {version.status === "published" ? `published ${when(version.publishedAt)}` : "draft"}
            </td>
            <td className="tabular-nums">{mad(version.priceMonthlyMinor)}</td>
            <td className="tabular-nums">{mad(version.priceYearlyMinor)}</td>
            <td className="tabular-nums">
              {version.welcomeCredits} welcome, {version.monthlyCredits}/month
            </td>
            <td className="tabular-nums">{version.childProfileCap}</td>
            <td>
              {[
                version.hd && "HD",
                version.narration && "narration",
                version.cleanPdf && "clean PDF",
              ]
                .filter(Boolean)
                .join(", ") || "—"}
              {` · ${version.storyLengths.join("/")}`}
              {` · Printed Book ${mad(version.printedBookPriceMinor)}`}
              {version.printedBookDiscountPercent > 0 && ` -${version.printedBookDiscountPercent}%`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AdminPlansPage({
  plans,
  costs,
  packs,
  actions,
}: {
  plans: PlanView[];
  costs: { action: string; credits: number }[];
  packs: CreditPackView[];
  actions: PlanActions;
}) {
  return (
    <AdminFrame
      area="/admin/plans"
      title="Plans"
      lead="Edit a draft, publish it, then migrate chosen Accounts."
    >
      {plans.map((plan) => {
        const [latest] = plan.versions;
        const published = plan.versions.filter((version) => version.status === "published");
        return (
          <section
            key={plan.id}
            className={`${CARD} space-y-6`}
            aria-labelledby={`plan-${plan.id}`}
          >
            <h2 id={`plan-${plan.id}`} className={H2}>
              {plan.name}
            </h2>
            <Versions versions={plan.versions} />
            {latest && <DraftForm planId={plan.id} base={latest} action={actions.saveDraft} />}
            {latest?.status === "draft" && (
              <PublishForm planId={plan.id} action={actions.publish} />
            )}
            <MigrateForm versions={published} preview={actions.preview} migrate={actions.migrate} />
          </section>
        );
      })}
      <section className={CARD}>
        <h2 className={H2}>Credit costs per action</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {costs.map((cost) => (
            <CreditCostForm key={cost.action} cost={cost} action={actions.setCreditCost} />
          ))}
        </div>
      </section>
      <section className={CARD}>
        <h2 className={H2}>Credit Packs</h2>
        <div className="mt-4 space-y-4">
          {packs.map((pack) => (
            <CreditPackForm key={pack.id} pack={pack} action={actions.saveCreditPack} />
          ))}
          <CreditPackForm action={actions.saveCreditPack} />
        </div>
      </section>
    </AdminFrame>
  );
}
