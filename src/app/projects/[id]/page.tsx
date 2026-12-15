import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page";
import { ProjectView } from "@/components/views/project";

export const metadata: Metadata = { title: "Project" };

export default function Page({ params }: PageProps<"/projects/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ id }) => (
        <ProjectView id={id} />
      ))}
    </Suspense>
  );
}
