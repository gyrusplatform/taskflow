"use client";

import { Empty } from "@/components/page";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Empty icon="repeat" title="This page ran into a problem">
      <p>Your tasks are still saved in this browser.</p>
      <button type="button" className="btn mt-4" onClick={retry}>
        Try again
      </button>
    </Empty>
  );
}
