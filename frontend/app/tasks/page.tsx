/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Plus, Search, Loader2 } from "lucide-react";
import { useState } from "react";
import { TaskBoard } from "@/components/task-board";
import { WorkspaceShell } from "@/components/workspace-shell";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/lib/store/auth-store";
import { useWorkspaceStore } from "@/lib/store/workspace-store";
import { toast } from "sonner";

export default function TasksPage() {
  const { activeOrganizationId } = useWorkspaceStore();
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const userId = useAuthStore((state) => state.user?.id);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [labelsModalTask, setLabelsModalTask] = useState<any>(null);
  const [form, setForm] = useState({ projectId: "", title: "", description: "", priority: "MEDIUM", status: "TODO", sprintId: "", assigneeId: "", dueDate: "" });
  const queryClient = useQueryClient();

  const { data: tasksRes, isLoading } = useQuery({
    queryKey: ['tasks', activeOrganizationId],
    queryFn: () => api.tasks.listAll(activeOrganizationId!, { limit: 1000 }),
    enabled: !!activeOrganizationId
  });

  const { data: projectsRes } = useQuery({
    queryKey: ["projects", activeOrganizationId],
    queryFn: () => api.projects.list(activeOrganizationId!),
    enabled: !!activeOrganizationId,
  });
  const projects = Array.isArray(projectsRes?.data?.data || projectsRes?.data) ? (projectsRes?.data?.data || projectsRes?.data) : [];

  const rawTasks = tasksRes?.data?.data || tasksRes?.data || [];
  const allTasks = Array.isArray(rawTasks) ? rawTasks : [];

  const { data: labelsRes } = useQuery({
    queryKey: ['labels', activeOrganizationId],
    queryFn: () => api.labels.list(activeOrganizationId!),
    enabled: !!activeOrganizationId
  });
  const labels = Array.isArray(labelsRes?.data?.data || labelsRes?.data) ? (labelsRes?.data?.data || labelsRes?.data) : [];

  const { data: sprintsRes } = useQuery({
    queryKey: ['sprints', activeOrganizationId, form.projectId],
    queryFn: () => api.sprints.list(activeOrganizationId!, form.projectId),
    enabled: !!activeOrganizationId && !!form.projectId
  });
  const sprints = Array.isArray(sprintsRes?.data?.data || sprintsRes?.data) ? (sprintsRes?.data?.data || sprintsRes?.data) : [];

  const selectedProject = projects.find((p: any) => p.id === form.projectId);
  const projectMembers = selectedProject?.projectMembers || [];

  const filteredTasks = allTasks.filter((t: any) =>
    t.title.toLowerCase().includes(query.toLowerCase()) &&
    (!projectFilter || t.projectId === projectFilter) &&
    (!priorityFilter || t.priority === priorityFilter) &&
    (!onlyMine || t.assigneeId === userId),
  );

  const createMutation = useMutation({
    mutationFn: () => api.tasks.create(activeOrganizationId!, form.projectId, {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: form.priority,
      sprintId: form.sprintId || undefined,
      assigneeId: form.assigneeId || undefined,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
    }),
    onSuccess: () => {
      toast.success("Task created");
      setForm({ projectId: "", title: "", description: "", priority: "MEDIUM", status: "TODO", sprintId: "", assigneeId: "", dueDate: "" });
      setIsCreateOpen(false);
      queryClient.invalidateQueries({ queryKey: ["tasks", activeOrganizationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const editMutation = useMutation({
    mutationFn: () => api.tasks.update(activeOrganizationId!, form.projectId, editingTask.id, {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: form.priority,
      status: form.status,
      sprintId: form.sprintId || undefined,
      assigneeId: form.assigneeId || undefined,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
    }),
    onSuccess: () => {
      toast.success("Task updated");
      setEditingTask(null);
      setIsCreateOpen(false);
      setForm({ projectId: "", title: "", description: "", priority: "MEDIUM", status: "TODO", sprintId: "", assigneeId: "", dueDate: "" });
      queryClient.invalidateQueries({ queryKey: ["tasks", activeOrganizationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const openEdit = (task: any) => {
    setEditingTask(task);
    setForm({ 
      projectId: task.projectId || "",
      title: task.title || "", 
      description: task.description || "", 
      priority: task.priority || "MEDIUM",
      status: task.status || "TODO",
      sprintId: task.sprintId || "",
      assigneeId: task.assigneeId || "",
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : ""
    });
    setIsCreateOpen(true);
  };

  const deleteMutation = useMutation({
    mutationFn: ({ projectId, taskId }: { projectId: string; taskId: string }) => api.tasks.delete(activeOrganizationId!, projectId, taskId),
    onSuccess: () => {
      toast.success("Task deleted");
      queryClient.invalidateQueries({ queryKey: ["tasks", activeOrganizationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ projectId, taskId, status }: { projectId: string; taskId: string; status: string }) => 
      api.tasks.update(activeOrganizationId!, projectId, taskId, { status }),
    onSuccess: () => {
      toast.success("Status updated");
      queryClient.invalidateQueries({ queryKey: ["tasks", activeOrganizationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const assignLabelMutation = useMutation({
    mutationFn: (labelId: string) => api.labels.assign(activeOrganizationId!, labelId, labelsModalTask.id),
    onSuccess: () => {
      toast.success("Label assigned");
      queryClient.invalidateQueries({ queryKey: ["tasks", activeOrganizationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const removeLabelMutation = useMutation({
    mutationFn: (labelId: string) => api.labels.remove(activeOrganizationId!, labelId, labelsModalTask.id),
    onSuccess: () => {
      toast.success("Label removed");
      queryClient.invalidateQueries({ queryKey: ["tasks", activeOrganizationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <WorkspaceShell title="Tasks">
      <main className="mx-auto max-w-[1440px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">Tasks</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Your team&apos;s work, from to do to done. Drag a card or use Move to.</p>
          </div>
          <button onClick={() => setIsCreateOpen(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-blue-700">
            <Plus size={17} />New task
          </button>
        </div>

        {isCreateOpen && (
          <form onSubmit={(event) => { event.preventDefault(); editingTask ? editMutation.mutate() : createMutation.mutate(); }} className="mt-6 rounded-xl border bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <select name="projectId" required disabled={!!editingTask} value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value, sprintId: "", assigneeId: "" })} className="rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-50">
                <option value="">Select project</option>
                {projects.map((project: any) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
              <input name="title" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Task title" className="rounded-lg border bg-background px-3 py-2 text-sm" />
              <textarea name="description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Description" rows={3} className="resize-y rounded-lg border bg-background px-3 py-2 text-sm" />
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <select name="priority" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} className="rounded-lg border bg-background px-3 py-2 text-sm">
                    {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                  </select>
                  {editingTask && (
                    <select name="status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="rounded-lg border bg-background px-3 py-2 text-sm">
                      {["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE", "CANCELLED"].map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}
                    </select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select name="sprintId" disabled={!form.projectId} value={form.sprintId} onChange={(event) => setForm({ ...form, sprintId: event.target.value })} className="rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-50">
                    <option value="">No sprint</option>
                    {sprints.map((sprint: any) => <option key={sprint.id} value={sprint.id}>{sprint.name}</option>)}
                  </select>
                  <select name="assigneeId" disabled={!form.projectId} value={form.assigneeId} onChange={(event) => setForm({ ...form, assigneeId: event.target.value })} className="rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-50">
                    <option value="">Unassigned</option>
                    {projectMembers.map((pm: any) => <option key={pm.user?.id} value={pm.user?.id}>{pm.user?.name || pm.user?.email}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    Due Date
                    <input type="date" name="dueDate" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground" />
                  </label>
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => { setIsCreateOpen(false); setEditingTask(null); setForm({ projectId: "", title: "", description: "", priority: "MEDIUM", status: "TODO", sprintId: "", assigneeId: "", dueDate: "" }); }} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
              <button disabled={createMutation.isPending || editMutation.isPending} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">{editingTask ? (editMutation.isPending ? "Updating..." : "Update task") : (createMutation.isPending ? "Creating..." : "Create task")}</button>
            </div>
          </form>
        )}

        {(() => {
          if (!labelsModalTask) return null;
          const activeLabelsModalTask = allTasks.find((t: any) => t.id === labelsModalTask.id) || labelsModalTask;
          
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
                <h2 className="text-lg font-semibold">Manage Labels</h2>
                <p className="text-sm text-muted-foreground line-clamp-1">{activeLabelsModalTask.title}</p>
                
                <div className="mt-4 flex flex-col gap-2">
                  <select id="label-select" className="rounded-lg border bg-background px-3 py-2 text-sm" defaultValue="">
                    <option value="" disabled>Select a label to assign...</option>
                    {labels
                      .filter((lbl: any) => !activeLabelsModalTask.taskLabels?.some((tl: any) => tl.labelId === lbl.id))
                      .map((l: any) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                  </select>
                  <button 
                    onClick={() => {
                      const select = document.getElementById('label-select') as HTMLSelectElement;
                      if (select.value) {
                        assignLabelMutation.mutate(select.value);
                        select.value = "";
                      }
                    }} 
                    disabled={assignLabelMutation.isPending}
                    className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
                  >
                    Assign Label
                  </button>
                </div>

                <div className="mt-6 flex flex-col gap-2 max-h-60 overflow-y-auto">
                  {!activeLabelsModalTask.taskLabels || activeLabelsModalTask.taskLabels.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No labels assigned.</p>
                  ) : (
                    activeLabelsModalTask.taskLabels.map((tl: any) => (
                      <div key={tl.labelId} className="flex items-center justify-between rounded-lg border p-2">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: tl.label?.color || '#ccc' }}></span>
                          <div className="text-sm font-medium">{tl.label?.name || 'Unknown Label'}</div>
                        </div>
                        <button onClick={() => removeLabelMutation.mutate(tl.labelId)} disabled={removeLabelMutation.isPending} className="text-red-500 hover:text-red-700 text-xs">Remove</button>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-6 flex justify-end">
                  <button onClick={() => setLabelsModalTask(null)} className="rounded-lg border px-4 py-2 text-sm font-semibold">Close</button>
                </div>
              </div>
            </div>
          );
        })()}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-10 items-center gap-2 rounded-lg border bg-card px-3 sm:w-72">
            <Search size={15} className="text-muted-foreground" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </div>
          <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} aria-label="Filter by project" className="h-10 rounded-lg border bg-card px-3 text-sm">
            <option value="">All projects</option>
            {projects.map((project: any) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>
          <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filter by priority" className="h-10 rounded-lg border bg-card px-3 text-sm">
            <option value="">All priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <button type="button" aria-pressed={onlyMine} onClick={() => setOnlyMine((value) => !value)} className={`h-10 rounded-lg border px-4 text-sm font-medium ${onlyMine ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>My tasks</button>
          <p className="text-sm text-muted-foreground sm:ml-auto">{filteredTasks.length} of {allTasks.length} tasks</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-16"><Loader2 size={24} className="animate-spin text-muted-foreground" /></div>
        ) : (
          <TaskBoard
            tasks={filteredTasks}
            busy={updateStatusMutation.isPending}
            onMove={(task, status) => updateStatusMutation.mutate({ projectId: task.projectId, taskId: task.id, status })}
            onLabels={setLabelsModalTask}
            onEdit={(task) => { openEdit(task); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            onDelete={(task) => { if (window.confirm(`Delete ${task.title}? This cannot be undone.`)) deleteMutation.mutate({ projectId: task.projectId, taskId: task.id }); }}
          />
        )}
      </main>
    </WorkspaceShell>
  );
}