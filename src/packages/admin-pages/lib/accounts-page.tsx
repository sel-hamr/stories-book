"use client";

import type { AccountView } from "../../admin/index";
import type { AccountRecord } from "../../identity/accounts";
import { type AccountActions, AccountActionsPanel } from "./account-actions";
import { AdminFrame } from "./admin-frame";
import { CARD, H2, INPUT, QUIET, TABLE, when } from "./styles";

function Flags({ account }: { account: AccountRecord }) {
  const flags = [
    account.admin && "Admin",
    account.banned && "Banned",
    account.twoFactorEnabled && "2FA",
  ].filter(Boolean);
  return <>{flags.length > 0 ? flags.join(" · ") : "—"}</>;
}

export function AdminAccountsPage({
  query,
  results,
  selected,
  actions,
  self,
}: {
  query: string;
  results: AccountRecord[];
  selected: AccountView | null;
  actions: AccountActions;
  /** The Admin looking: they can't change their own admin flag, ban or delete themselves. */
  self: string;
}) {
  return (
    <AdminFrame area="/admin/accounts" title="Accounts" lead="Look up an Account by email or name.">
      <form className="flex max-w-lg gap-2" action="/admin/accounts">
        <input
          name="q"
          defaultValue={query}
          placeholder="amina@example.com"
          aria-label="Email or name"
          className={INPUT}
        />
        <button type="submit" className={QUIET}>
          Search
        </button>
      </form>
      {query && (
        <table className={TABLE}>
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Signed up</th>
              <th>Flags</th>
            </tr>
          </thead>
          <tbody>
            {results.map((account) => (
              <tr key={account.id}>
                <td>
                  <a
                    className="underline"
                    href={`/admin/accounts?q=${encodeURIComponent(query)}&id=${account.id}`}
                  >
                    <bdi>{account.email}</bdi>
                  </a>
                </td>
                <td>
                  <bdi>{account.name}</bdi>
                </td>
                <td>{when(account.createdAt)}</td>
                <td>
                  <Flags account={account} />
                </td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr>
                <td colSpan={4} className="text-muted-foreground">
                  No Account matches.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      {selected && (
        <AccountDetail view={selected} actions={actions} self={selected.account.id === self} />
      )}
    </AdminFrame>
  );
}

function AccountDetail({
  view,
  actions,
  self,
}: {
  view: AccountView;
  actions: AccountActions;
  self: boolean;
}) {
  const { account, entitlements, balance, override, pending, subscription, stories } = view;
  return (
    <section className="space-y-6" aria-labelledby="account-title">
      <div className={CARD}>
        <h2 id="account-title" className={H2}>
          <bdi>{account.name}</bdi> · <bdi>{account.email}</bdi>
        </h2>
        <dl className="mt-4 grid gap-x-8 gap-y-2 text-[14px] sm:grid-cols-[max-content_1fr]">
          <dt className="text-muted-foreground">Flags</dt>
          <dd>
            <Flags account={account} />
          </dd>
          <dt className="text-muted-foreground">Plan</dt>
          <dd>
            {entitlements.plan.name} v{entitlements.plan.version}
            {pending && ` → version #${pending.planVersionId} on ${when(pending.effectiveAt)}`}
          </dd>
          <dt className="text-muted-foreground">Subscription</dt>
          <dd>
            {subscription
              ? `${subscription.period}, paid until ${when(subscription.paidUntil)}`
              : "—"}
          </dd>
          <dt className="text-muted-foreground">Credits</dt>
          <dd className="tabular-nums">
            {balance.total} ({balance.plan} Plan, {balance.pack} Pack)
          </dd>
          <dt className="text-muted-foreground">Override</dt>
          <dd>{override ? `${JSON.stringify(override.features)} (${override.reason})` : "—"}</dd>
        </dl>
      </div>
      <AccountActionsPanel
        accountId={account.id}
        account={account}
        override={override}
        actions={actions}
        self={self}
      />
      <div className={CARD}>
        <h3 className={H2}>Stories</h3>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Metadata only: the content of private Stories stays with the family.
        </p>
        <table className={`${TABLE} mt-4`}>
          <thead>
            <tr>
              <th>Title</th>
              <th>Chapter</th>
              <th>Status</th>
              <th>Credits</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {stories.map((story) => (
              <tr key={story.id}>
                <td>
                  <bdi>{story.title ?? "—"}</bdi>
                </td>
                <td>{story.chapter}</td>
                <td>{story.status}</td>
                <td className="tabular-nums">{story.credits}</td>
                <td>{when(story.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
