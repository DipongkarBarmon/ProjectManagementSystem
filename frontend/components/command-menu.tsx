/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { useWorkspaceStore } from "@/lib/store/workspace-store";

const pages = ["Dashboard", "Projects", "Tasks", "Teams", "Sprints", "Labels", "Comments", "Activity", "Members", "Settings"];
const toList = (response: any): any[] => {
  const data = response?.data?.data || response?.data;
  return Array.isArray(data) ? data : [];
};

/** Ctrl+K / Cmd+K: jump to any page, project or task. */
export function CommandMenu() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const organizationId = useWorkspaceStore((state) => state.activeOrganizationId);

  // Data is fetched only once the menu is opened.
  const tasks = useQuery({ queryKey: ["search", "tasks", organizationId], queryFn: () => api.tasks.listAll(organizationId!, { limit: 1000 }), enabled: open && !!organizationId });
  const projects = useQuery({ queryKey: ["search", "projects", organizationId], queryFn: () => api.projects.list(organizationId!, { limit: 100 }), enabled: open && !!organizationId });

  function show() {
    setQuery("");
    setActive(0);
    setOpen(true);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const needle = query.trim().toLowerCase();
  const results = [
    ...pages.map((name) => ({ key: `page-${name}`, kind: "Page", name, href: `/${name.toLowerCase()}` })),
    ...toList(projects.data).map((project) => ({ key: project.id, kind: "Project", name: project.name as string, href: "/projects" })),
    ...toList(tasks.data).map((task) => ({ key: task.id, kind: "Task", name: task.title as string, href: `/tasks/${task.id}` })),
  ].filter((item) => item.name.toLowerCase().includes(needle)).slice(0, 12);

  function go(href: string) {
    dialog.current?.close();
    router.push(href);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + results.length) % Math.max(results.length, 1));
    }
    if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      go(results[active].href);
    }
  }

  return (
    <>
      <button type="button" onClick={show} className="flex h-9 items-center gap-2 rounded-lg border bg-card px-3 text-sm text-muted-foreground hover:text-foreground sm:w-64" aria-label="Search">
        <Search size={15} />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-[11px] sm:inline">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}
        aria-label="Search the workspace"
        className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-2xl border bg-card p-0 text-foreground shadow-2xl backdrop:bg-slate-950/50"
      >
        <input
          autoFocus
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={onKeyDown}
          placeholder="Search pages, projects and tasks"
          aria-label="Search pages, projects and tasks"
          className="w-full border-b bg-transparent px-4 py-4 text-sm outline-none"
        />
        <ul className="max-h-80 overflow-y-auto p-2">
          {results.map((item, index) => (
            <li key={item.key}>
              <button type="button" onClick={() => go(item.href)} onMouseEnter={() => setActive(index)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${index === active ? "bg-muted" : ""}`}>
                <span className="truncate">{item.name}</span>
                <span className="text-xs text-muted-foreground">{item.kind}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">{tasks.isFetching || projects.isFetching ? "Searching…" : "Nothing matches. Try a shorter word."}</li>}
        </ul>
      </dialog>
    </>
  );
}
