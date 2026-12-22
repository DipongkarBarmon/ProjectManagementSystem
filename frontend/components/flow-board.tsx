"use client";

import { useState } from "react";

const stages = [
  { label: "To do", dot: "bg-slate-400" },
  { label: "In progress", dot: "bg-blue-600" },
  { label: "In review", dot: "bg-amber-500" },
  { label: "Done", dot: "bg-emerald-500" },
];

const startingTasks = [
  { title: "Draft the launch checklist", project: "Marketing site", stage: 0 },
  { title: "Invite the design team", project: "Mobile app", stage: 0 },
  { title: "Fix payment error messages", project: "Online store", stage: 1 },
  { title: "Review account settings", project: "Mobile app", stage: 2 },
  { title: "Write empty states", project: "Online store", stage: 3 },
];

/** A sample board visitors can try: each click moves a task one stage forward. */
export function FlowBoard() {
  const [tasks, setTasks] = useState(startingTasks);
  const done = tasks.filter((task) => task.stage === 3).length;

  function advance(title: string) {
    setTasks((current) => current.map((task) => (task.title === title ? { ...task, stage: (task.stage + 1) % stages.length } : task)));
  }

  return (
    <div className="mt-14 rounded-3xl bg-white/[.06] p-3 sm:p-4">
      <div className="flex flex-wrap justify-between gap-2 px-2 pb-4 pt-1 text-sm text-blue-200">
        <p>Try it: select a task to move it forward.</p>
        <p aria-live="polite">{done} of {tasks.length} done</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stages.map((stage, index) => (
          <div key={stage.label} className="min-h-32 rounded-2xl bg-white/[.06] p-3 lg:min-h-56">
            <h2 className="flex items-center gap-2 px-1 text-sm font-semibold"><span className={`size-2.5 rounded-full ${stage.dot}`} />{stage.label}</h2>
            <div className="mt-3 space-y-2">
              {tasks.filter((task) => task.stage === index).map((task) => (
                <button key={task.title} type="button" onClick={() => advance(task.title)} className="animate-rise-in block w-full rounded-xl bg-white p-3.5 text-left text-ink transition-shadow hover:shadow-[0_0_0_3px_#7dd3fc]">
                  <span className="block text-sm font-semibold leading-snug">{task.title}</span>
                  <span className="mt-2 block text-xs text-slate-500">{task.project}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
