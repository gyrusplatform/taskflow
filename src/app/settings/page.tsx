import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page";
import { SettingsView } from "@/components/views/settings";
import { deployment } from "@/lib/deployment";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsView />
      <h2 className="mb-2 mt-8 font-semibold">Deployment</h2>
      <section className="card px-5 py-4">
        <Suspense fallback={<p className="text-sm text-muted">Asking the server</p>}>
          <DeploymentInfo />
        </Suspense>
      </section>
    </>
  );
}

async function DeploymentInfo() {
  await connection();
  const info = deployment();
  const rows = [
    ["Version", info.version],
    ["Environment", info.environment],
    ["Server started", `${info.startedAt.slice(0, 16).replace("T", " ")} UTC`],
  ];
  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      {rows.map(([name, value]) => (
        <div key={name} className="min-w-0">
          <dt className="text-[13px] text-muted">{name}</dt>
          <dd className="break-words font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
