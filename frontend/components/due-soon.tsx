/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { addDays, endOfDay, format, isBefore, startOfDay } from "date-fns";
import Link from "next/link";
import { useState } from "react";

/** Open tasks that are overdue or due within seven days, earliest first. */
export function DueSoon({ tasks, userId, loading }: { tasks: any[]; userId?: string; loading: boolean }) {
  const [mine, setMine] = useState(false);
  const today = startOfDay(new Date());
  const limit = endOfDay(addDays(today, 7));
  const due = tasks
    .filter((task) => task.dueDate && !["DONE", "CANCELLED"].includes(task.status) && new Date(task.dueDate) <= limit)
    .filter((task) => !mine || task.assigneeId === userId)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  return (
    <section className="mt-6 rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="font-semibold">Needs attention</h2>
          <p className="mt-1 text-xs text-muted-foreground">Overdue, or due in the next 7 days</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {[["Everyone", false], ["Mine", true]].map(([label, value]) => (
            <button key={label as string} type="button" aria-pressed={mine === value} onClick={() => setMine(value as boolean)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${mine === value ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{label as string}</button>
          ))}
        </div>
      </div>
      {loading ? <p className="p-6 text-sm text-muted-foreground">Loading tasks…</p> : due.length === 0 ? (
        <p className="p-6 text-sm text-muted-foreground">Nothing is due in the next 7 days.</p>
      ) : (
        <ul className="max-h-80 divide-y overflow-y-auto">
          {due.map((task) => {
            const late = isBefore(new Date(task.dueDate), today);
            return (
              <li key={task.id}>
                <Link href={`/tasks/${task.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{task.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{task.project?.name}</span>
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${late ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>{late ? "Overdue, " : "Due "}{format(new Date(task.dueDate), "MMM d")}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
