"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";

const views = [
  { name: "Task board", title: "See every task move", text: "Drag work from To do to Done, and filter by project, priority or your own name.", rows: [["Fix payment error messages", "In progress", "bg-blue-600"], ["Review account settings", "In review", "bg-amber-500"], ["Write empty states", "Done", "bg-emerald-500"]] },
  { name: "Due soon", title: "Catch late work early", text: "The dashboard lists what is overdue or due this week, for the whole team or just for you.", rows: [["Draft the launch checklist", "Overdue", "bg-red-500"], ["Invite the design team", "Due tomorrow", "bg-amber-500"], ["Set up analytics", "Due Friday", "bg-slate-400"]] },
  { name: "Quick search", title: "Jump anywhere with Ctrl K", text: "Find a page, project or task by typing a few letters.", rows: [["Tasks", "Page", "bg-slate-400"], ["Online store", "Project", "bg-blue-600"], ["Test checkout on mobile", "Task", "bg-emerald-500"]] },
];

export function ProductTour() {
  const [selected, setSelected] = useState(0);
  const view = views[selected];
  return (
    <section id="features" className="border-b bg-card">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <h2 className="max-w-2xl text-3xl font-semibold sm:text-5xl">Less chasing. More finished work.</h2>
        <div className="mt-8 flex flex-wrap gap-2">
          {views.map((item, index) => (
            <button key={item.name} type="button" aria-pressed={index === selected} onClick={() => setSelected(index)} className={`rounded-full border px-5 py-2.5 text-sm font-semibold ${index === selected ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{item.name}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-8 rounded-3xl bg-muted p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <h3 className="font-display text-2xl font-semibold">{view.title}</h3>
            <p className="mt-3 max-w-md leading-7 text-muted-foreground">{view.text}</p>
          </div>
          <ul key={view.name} className="animate-rise-in space-y-3" aria-label={`Sample of ${view.name}`}>
            {view.rows.map(([title, state, dot]) => (
              <li key={title} className="flex items-center gap-3 rounded-xl border bg-card p-4 text-sm">
                <span className={`size-2.5 shrink-0 rounded-full ${dot}`} />
                <span className="min-w-0 flex-1 font-semibold">{title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{state}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const roles = [
  ["Organization admin", "Runs the workspace", ["Invite members", "Manage the organization", "Choose a plan"]],
  ["Project manager", "Plans the work", ["Create tasks", "Assign people", "Plan sprints"]],
  ["Team leader", "Keeps the team moving", ["Follow team progress", "Spot blocked work", "Comment on tasks"]],
  ["Member", "Gets things done", ["See assigned tasks", "Update task status", "Comment on tasks"]],
] as const;

export function Roles() {
  return (
    <section id="why-taskflow" className="border-y bg-card">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <h2 className="max-w-2xl text-3xl font-semibold sm:text-5xl">A clear job for everyone on the team.</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map(([role, summary, actions]) => (
            <div key={role} className="border-t-4 border-primary pt-5">
              <h3 className="text-lg font-semibold">{role}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{summary}</p>
              <ul className="mt-5 space-y-2.5 text-sm">
                {actions.map((action) => <li key={action} className="flex items-center gap-2"><Check size={15} className="text-primary" />{action}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const questions = [
  ["Can I start for free?", "Yes. Create an account and a workspace on the Free plan, and upgrade later if you need more."],
  ["How do I add my team?", "An organization admin sends invitations by email. Each person joins with the role you choose."],
  ["Can I sign in with Google?", "Yes. You can use Google or an email address and password."],
  ["Does it work on a phone?", "Yes. TaskFlow runs in your browser and adapts to small screens, in light or dark mode."],
];

export function Questions() {
  return (
    <section id="questions" className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
      <h2 className="text-3xl font-semibold sm:text-4xl">Common questions</h2>
      <div className="mt-8 border-t">
        {questions.map(([question, answer]) => (
          <details key={question} className="group border-b py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{question}<Plus size={18} className="shrink-0 text-primary group-open:rotate-45" /></summary>
            <p className="mt-3 leading-7 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
