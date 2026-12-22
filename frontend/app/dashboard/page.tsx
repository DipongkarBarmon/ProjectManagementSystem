/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { ArrowUpRight, CheckCircle2, FolderKanban, ListTodo, Plus, Users, Loader2 } from "lucide-react";
import Link from "next/link";
import { DueSoon } from "@/components/due-soon";
import { WorkspaceShell } from "@/components/workspace-shell";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useWorkspaceStore } from "@/lib/store/workspace-store";
import { useAuthStore } from "@/lib/store/auth-store";
import { format, formatDistanceToNow } from "date-fns";

const flowStages = [
  { key: "TODO", label: "To do", color: "bg-slate-400" },
  { key: "IN_PROGRESS", label: "In progress", color: "bg-blue-600" },
  { key: "IN_REVIEW", label: "In review", color: "bg-amber-500" },
  { key: "DONE", label: "Done", color: "bg-emerald-500" },
  { key: "BLOCKED", label: "Blocked", color: "bg-red-500" },
];

function Stat({ label, value, icon: Icon, loading }: { label: string; value: string | number; icon: typeof FolderKanban; loading?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <Icon size={18} className="text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="ml-auto font-display text-2xl font-semibold tabular-nums">
        {loading ? <Loader2 size={18} className="animate-spin text-muted-foreground" /> : value}
      </p>
    </div>
  );
}

export default function DashboardPage() { 
  const { activeOrganizationId, organizations } = useWorkspaceStore();
  const { user } = useAuthStore();
  const activeOrganization = organizations.find((organization) => organization.id === activeOrganizationId);

  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ['dashboard', 'projects', activeOrganizationId],
    queryFn: () => api.projects.list(activeOrganizationId!),
    enabled: !!activeOrganizationId
  });

  const { data: tasksRes, isLoading: tasksLoading } = useQuery({
    queryKey: ['dashboard', 'tasks', activeOrganizationId],
    queryFn: () => api.tasks.listAll(activeOrganizationId!, { limit: 1000 }),
    enabled: !!activeOrganizationId
  });

  const { data: membersRes, isLoading: membersLoading } = useQuery({
    queryKey: ['dashboard', 'members', activeOrganizationId],
    queryFn: () => api.members.list(activeOrganizationId!),
    enabled: !!activeOrganizationId
  });

  const { data: activityRes, isLoading: activityLoading } = useQuery({
    queryKey: ['dashboard', 'activity', activeOrganizationId],
    queryFn: () => api.activity.list(activeOrganizationId!),
    enabled: !!activeOrganizationId
  });

  const rawProjects = projectsRes?.data?.data || projectsRes?.data || [];
  const rawTasks = tasksRes?.data?.data || tasksRes?.data || [];
  const rawMembers = membersRes?.data?.data || membersRes?.data || [];
  
  const statsLoading = projectsLoading || tasksLoading || membersLoading;

  const stats = {
    activeProjects: Array.isArray(rawProjects) ? rawProjects.filter(p => p.status !== 'ARCHIVED').length : 0,
    openTasks: Array.isArray(rawTasks) ? rawTasks.filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED').length : 0,
    completedTasks: Array.isArray(rawTasks) ? rawTasks.filter(t => t.status === 'DONE').length : 0,
    teamMembers: membersRes?.meta?.total || (Array.isArray(rawMembers) ? rawMembers.length : 0)
  };
  
  // Try to safely extract projects, fallback to empty array
  // If backend wraps in .data or not, we handle both
  const projects = Array.isArray(rawProjects) ? rawProjects.slice(0, 5) : [];

  const flow = flowStages.map((stage) => ({
    ...stage,
    count: Array.isArray(rawTasks) ? rawTasks.filter((t) => t.status === stage.key).length : 0,
  }));
  // Blocked only takes a column when something is actually stuck.
  const shownFlow = flow.filter((stage) => stage.key !== "BLOCKED" || stage.count > 0);
  const flowTotal = flow.reduce((sum, stage) => sum + stage.count, 0);

  const rawActivity = activityRes?.data?.data || activityRes?.data || [];
  const activities = Array.isArray(rawActivity) ? rawActivity.slice(0, 5) : [];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = format(new Date(), 'EEEE, MMMM d, yyyy');
  const firstName = user?.name?.split(' ')[0] || 'User';

  return (
    <WorkspaceShell title="Dashboard">
      <main className="mx-auto max-w-[1440px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1 text-sm font-medium text-primary">{today}</p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{greeting}, {firstName}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Here is what is happening across {activeOrganization?.name || "your workspace"}.
            </p>
            {activeOrganization && (
              <p className="mt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Your role: {activeOrganization.myRole.replace(/_/g, " ")}
              </p>
            )}
          </div>
          <Link href="/tasks" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-blue-700">
            <Plus size={17} />Create task
          </Link>
        </div>

        <section className="mt-7 overflow-hidden rounded-2xl border bg-card" aria-label="Task flow">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">Where the work is</h2>
              <p className="text-sm text-muted-foreground">{flowTotal} {flowTotal === 1 ? "task" : "tasks"} in the flow</p>
            </div>
            <div className="mt-4 flex h-3 gap-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              {flow.filter((stage) => stage.count > 0).map((stage) => (
                <div key={stage.key} className={stage.color} style={{ flexGrow: stage.count }} />
              ))}
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(7rem,1fr))]">
              {shownFlow.map((stage) => (
                <div key={stage.key}>
                  <dt className="flex items-center gap-2 text-sm text-muted-foreground"><span className={`size-2 rounded-full ${stage.color}`} />{stage.label}</dt>
                  <dd className="mt-1 font-display text-4xl font-semibold tabular-nums">{tasksLoading ? "–" : stage.count}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid divide-y border-t bg-muted/40 md:grid-cols-4 md:divide-x md:divide-y-0">
            <Stat label="Active projects" value={stats.activeProjects} loading={statsLoading} icon={FolderKanban} />
            <Stat label="Open tasks" value={stats.openTasks} loading={statsLoading} icon={ListTodo} />
            <Stat label="Completed" value={stats.completedTasks} loading={statsLoading} icon={CheckCircle2} />
            <Stat label="Members" value={stats.teamMembers} loading={statsLoading} icon={Users} />
          </div>
        </section>

        <DueSoon tasks={Array.isArray(rawTasks) ? rawTasks : []} userId={user?.id} loading={tasksLoading} />

        <section className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <div className="rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="font-semibold">Project overview</h2>
                <p className="mt-1 text-xs text-muted-foreground">Progress across active work</p>
              </div>
              <Link href="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                View all <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="divide-y">
              {projectsLoading ? (
                <div className="flex justify-center p-8"><Loader2 size={24} className="animate-spin text-muted-foreground" /></div>
              ) : projects.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">No active projects</div>
              ) : (
                projects.map((project: any) => {
                  // Mock a progress value if backend doesn't provide it yet
                  const progress = project.progress || 0;
                  const color = project.color || "bg-blue-600";
                  
                  return (
                    <div key={project.id} className="px-5 py-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={`size-2.5 shrink-0 rounded-full ${color}`} />
                          <span className="truncate text-sm font-semibold">{project.name}</span>
                        </div>
                        <span className="text-sm font-semibold">{progress}%</span>
                      </div>
                      <div className="mt-3 h-1.5 rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
                      </div>
                      <div className="mt-3 flex justify-between text-xs text-muted-foreground">
                        <span>{project.status.replace(/_/g, ' ')}</span>
                        <span>{format(new Date(project.updatedAt), 'MMM d, yyyy')}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Recent activity</h2>
                <p className="mt-1 text-xs text-muted-foreground">Latest workspace updates</p>
              </div>
              <Link href="/activity" className="text-xs font-semibold text-primary">View all</Link>
            </div>
            <div className="mt-6 space-y-5 text-xs leading-5">
              {activityLoading ? (
                <div className="flex justify-center p-4"><Loader2 size={20} className="animate-spin text-muted-foreground" /></div>
              ) : activities.length === 0 ? (
                <div className="text-center text-muted-foreground">No recent activity</div>
              ) : (
                activities.map((act: any) => (
                  <p key={act.id}>
                    <strong>{act.user?.name || 'User'}</strong> {act.action.toLowerCase().replace(/_/g, ' ')} <strong>{act.entityType}</strong>
                    <span className="block text-muted-foreground">{formatDistanceToNow(new Date(act.createdAt), { addSuffix: true })}</span>
                  </p>
                ))
              )}
            </div>
          </div>
        </section>
      </main>
    </WorkspaceShell>
  ); 
}