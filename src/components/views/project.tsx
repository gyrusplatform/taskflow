"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToday } from "@/lib/clock";
import { compareTasks } from "@/lib/stats";
import { deleteProject, useAppState } from "@/lib/store";
import { showProjectForm } from "@/lib/ui";
import { Icon } from "../icon";
import { Empty, PageHeader, PageSkeleton, Section } from "../page";
import { QuickAdd } from "../quick-add";
import { ProjectDot } from "../task-meta";
import { TaskList } from "../task-row";

export function ProjectView({ id }: { id: string }) {
  const state = useAppState();
  const today = useToday();
  const router = useRouter();
  if (!state) return <PageSkeleton />;

  const project = state.projects.find((p) => p.id === id);
  if (!project) {
    return (
      <Empty icon="board" title="This project is not in this browser">
        <p>It may have been deleted, or created on another device.</p>
        <Link href="/" className="btn mt-4">
          Go to Today
        </Link>
      </Empty>
    );
  }
  const tasks = state.tasks.filter((t) => t.projectId === id);
  const done = tasks.filter((t) => t.status === "done").sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const open = tasks.filter((t) => t.status !== "done").sort(compareTasks);
  const groups = [
    { title: "In progress", tasks: open.filter((t) => t.status === "doing") },
    { title: "To do", tasks: open.filter((t) => t.status === "todo") },
  ];
  const lists = { projects: [], today };

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <ProjectDot color={project.color} size={14} />
            {project.name}
          </span>
        }
        subtitle={tasks.length ? `${done.length} of ${tasks.length} tasks done` : "No tasks yet"}
      >
        <button type="button" className="icon-btn" aria-label="Edit project" title="Edit project" onClick={() => showProjectForm(id)}>
          <Icon name="edit" />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Delete project"
          title="Delete project"
          onClick={() => {
            router.push("/");
            deleteProject(id);
          }}
        >
          <Icon name="trash" />
        </button>
      </PageHeader>
      <QuickAdd defaults={{ projectId: id }} />
      {groups.map(
        (g) =>
          g.tasks.length > 0 && (
            <Section key={g.title} title={g.title} count={g.tasks.length}>
              <TaskList tasks={g.tasks} {...lists} />
            </Section>
          ),
      )}
      {open.length === 0 && (
        <Empty icon="check" title={done.length ? "Everything here is done" : "A fresh start"}>
          Tasks you add on this page join this project.
        </Empty>
      )}
      {done.length > 0 && (
        <details className="mt-7">
          <summary className="min-h-9 border-b border-line py-1.5 text-sm font-semibold">
            Completed <span className="ml-1 font-normal tabular-nums text-faint">{done.length}</span>
          </summary>
          <TaskList tasks={done} {...lists} />
        </details>
      )}
    </>
  );
}
