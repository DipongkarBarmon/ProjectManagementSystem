/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { format, isBefore, startOfDay } from "date-fns";
import { Calendar, Pencil, Tag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const columns = [
  { status: "TODO", label: "To do", dot: "bg-slate-400" },
  { status: "IN_PROGRESS", label: "In progress", dot: "bg-blue-600" },
  { status: "IN_REVIEW", label: "In review", dot: "bg-amber-500" },
  { status: "DONE", label: "Done", dot: "bg-emerald-500" },
  { status: "BLOCKED", label: "Blocked", dot: "bg-red-500" },
  { status: "CANCELLED", label: "Cancelled", dot: "bg-slate-500" },
];

// Mirrors the transitions the backend accepts (task.service.ts, updateTask).
const nextStatuses: Record<string, string[]> = {
  TODO: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["IN_REVIEW", "BLOCKED", "CANCELLED"],
  IN_REVIEW: ["DONE", "IN_PROGRESS", "CANCELLED"],
  BLOCKED: ["IN_PROGRESS", "CANCELLED"],
};

const priorityStyle: Record<string, string> = {
  URGENT: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  HIGH: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  MEDIUM: "bg-blue-50 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  LOW: "bg-muted text-muted-foreground",
};

const titleCase = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
const labelFor = (status: string) => columns.find((column) => column.status === status)?.label ?? status;

type Props = {
  tasks: any[];
  busy: boolean;
  onMove: (task: any, status: string) => void;
  onLabels: (task: any) => void;
  onEdit: (task: any) => void;
  onDelete: (task: any) => void;
};

export function TaskBoard({ tasks, busy, onMove, onLabels, onEdit, onDelete }: Props) {
  const [dragged, setDragged] = useState<any>(null);
  const accepts = (status: string) => !!dragged && !!nextStatuses[dragged.status]?.includes(status);

  // Blocked and Cancelled appear only when they hold tasks or can take the one being dragged.
  const shown = columns.filter(
    (column) => !["BLOCKED", "CANCELLED"].includes(column.status) || accepts(column.status) || tasks.some((task) => task.status === column.status),
  );

  return (
    <div className="mt-4 grid auto-cols-[minmax(16rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-3">
      {shown.map((column) => {
        const inColumn = tasks.filter((task) => task.status === column.status);
        return (
          <section
            key={column.status}
            aria-label={column.label}
            onDragOver={(event) => { if (accepts(column.status)) event.preventDefault(); }}
            onDrop={(event) => { event.preventDefault(); if (accepts(column.status)) onMove(dragged, column.status); setDragged(null); }}
            className={`flex min-h-80 flex-col rounded-2xl bg-muted p-2.5 outline-2 -outline-offset-2 transition-opacity ${accepts(column.status) ? "outline-dashed outline-primary" : dragged && dragged.status !== column.status ? "outline-transparent opacity-50" : "outline-transparent"}`}
          >
            <h2 className="flex items-center gap-2 px-1.5 py-1 text-sm font-semibold">
              <span className={`size-2.5 rounded-full ${column.dot}`} />
              {column.label}
              <span className="ml-auto font-medium tabular-nums text-muted-foreground">{inColumn.length}</span>
            </h2>
            <ul className="mt-2 space-y-2">
              {inColumn.map((task) => {
                const moves = nextStatuses[task.status] ?? [];
                const due = task.dueDate ? new Date(task.dueDate) : null;
                const overdue = due && !["DONE", "CANCELLED"].includes(task.status) && isBefore(due, startOfDay(new Date()));
                return (
                  <li
                    key={task.id}
                    draggable={moves.length > 0 && !busy}
                    onDragStart={(event) => { event.dataTransfer.setData("text/plain", task.id); setDragged(task); }}
                    onDragEnd={() => setDragged(null)}
                    className={`rounded-xl border bg-card p-3.5 ${moves.length ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    <Link href={`/tasks/${task.id}`} className="block text-sm font-semibold leading-snug hover:underline">{task.title}</Link>
                    <p className="mt-1 text-xs text-muted-foreground">{task.project?.name || "Unknown project"}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                      <span className={`rounded-full px-2 py-0.5 ${priorityStyle[task.priority] ?? priorityStyle.LOW}`}>{titleCase(task.priority || "LOW")}</span>
                      {task.taskLabels?.map((item: any) => (
                        <span key={item.labelId} className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5">
                          <span className="size-1.5 rounded-full" style={{ backgroundColor: item.label?.color }} />
                          {item.label?.name}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                      {task.assignee ? (
                        <span title={task.assignee.name || task.assignee.email} className="flex size-6 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-800">
                          {(task.assignee.name || task.assignee.email).slice(0, 2).toUpperCase()}
                        </span>
                      ) : <span>Unassigned</span>}
                      {due && <span className={`inline-flex items-center gap-1 ${overdue ? "font-semibold text-red-600 dark:text-red-400" : ""}`}><Calendar size={12} />{format(due, "MMM d")}{overdue ? ", overdue" : ""}</span>}
                    </div>
                    <div className="mt-3 flex items-center gap-1 border-t pt-2">
                      {moves.length > 0 && (
                        <select
                          aria-label={`Move ${task.title} to another status`}
                          value=""
                          disabled={busy}
                          onChange={(event) => onMove(task, event.target.value)}
                          className="min-w-0 rounded-md bg-transparent py-1 text-xs font-medium text-primary"
                        >
                          <option value="" disabled>Move to…</option>
                          {moves.map((status) => <option key={status} value={status} className="bg-card text-foreground">{labelFor(status)}</option>)}
                        </select>
                      )}
                      <button onClick={() => onLabels(task)} aria-label={`Labels for ${task.title}`} title="Labels" className="ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Tag size={14} /></button>
                      <button onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} title="Edit" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil size={14} /></button>
                      <button onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`} title="Delete" className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"><Trash2 size={14} /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {inColumn.length === 0 && <p className="px-1.5 py-6 text-center text-xs text-muted-foreground">No tasks here</p>}
          </section>
        );
      })}
    </div>
  );
}
