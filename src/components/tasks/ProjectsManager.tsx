import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  FolderKanban,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ProjectItem,
  SessionRecord,
  TaskItem,
  TaskPriority,
  WorkspaceCategory,
} from '../../types';
import {
  PROJECT_COLORS,
  PROJECT_TEMPLATES,
  WORKSPACE_CATEGORIES,
  computeProjectMetrics,
} from '../../shared/projects';
import { Button, Card, cx } from '../ui/primitives';

interface ProjectsManagerProps {
  projects: ProjectItem[];
  tasks: TaskItem[];
  history: SessionRecord[];
  onSaveProjects: (projects: ProjectItem[]) => void;
  onUpdateTasks: (tasks: TaskItem[]) => void;
  onStartProjectFocus: (project: ProjectItem) => void;
}

export function ProjectsManager({
  projects,
  tasks,
  history,
  onSaveProjects,
  onUpdateTasks,
  onStartProjectFocus,
}: ProjectsManagerProps) {
  const [workspaceFilter, setWorkspaceFilter] = useState<'All' | WorkspaceCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'archived'>('active');

  // Create project form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workspace, setWorkspace] = useState<WorkspaceCategory>('Projects');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);

  const [newTaskByProj, setNewTaskByProj] = useState<Record<string, string>>({});

  const visibleProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.status === statusFilter &&
          (workspaceFilter === 'All' || p.workspace === workspaceFilter),
      ),
    [projects, statusFilter, workspaceFilter],
  );

  const handleCreateProject = () => {
    if (!name.trim()) return;
    const now = Date.now();
    const item: ProjectItem = {
      id: `proj-${now}`,
      name: name.trim(),
      description: description.trim() || undefined,
      workspace,
      color,
      deadline: deadline || undefined,
      priority,
      status: 'active',
      milestones: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveProjects([item, ...projects]);
    setName('');
    setDescription('');
    setDeadline('');
  };

  const handleUseTemplate = (tpl: (typeof PROJECT_TEMPLATES)[number]) => {
    const now = Date.now();
    const item: ProjectItem = {
      ...tpl,
      id: `proj-${now}`,
      milestones: tpl.milestones.map((m, i) => ({ ...m, id: `ms-${now}-${i}` })),
      createdAt: now,
      updatedAt: now,
    };
    onSaveProjects([item, ...projects]);
  };

  const handleDeleteProject = (proj: ProjectItem) => {
    // Reassign tasks cleanly so task data is never lost
    onUpdateTasks(
      tasks.map((t) => (t.project === proj.name ? { ...t, project: undefined } : t)),
    );
    onSaveProjects(projects.filter((p) => p.id !== proj.id));
  };

  const handleAddProjectTask = (proj: ProjectItem) => {
    const title = (newTaskByProj[proj.id] || '').trim();
    if (!title) return;
    const task: TaskItem = {
      id: `task-proj-${Date.now()}`,
      title,
      completed: false,
      status: 'todo',
      priority: proj.priority,
      project: proj.name,
      dueDate: proj.deadline,
      estimatedMinutes: 25,
      actualMinutes: 0,
      subtasks: [],
      tag: 'Deep Work',
      createdAt: Date.now(),
    };
    onUpdateTasks([task, ...tasks]);
    setNewTaskByProj((prev) => ({ ...prev, [proj.id]: '' }));
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header & Workspace Filter */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <FolderKanban size={15} /> Projects &amp; Workspaces
            </div>
            <h2 className="font-serif text-2xl text-[var(--foreground)] mt-1">
              Organize Meaningful Initiatives
            </h2>
            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
              Group tasks, milestones, and focus time by workspace without duplicating your task list.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', ...WORKSPACE_CATEGORIES] as const).map((ws) => (
            <button
              key={ws}
              type="button"
              onClick={() => setWorkspaceFilter(ws)}
              className={cx(
                'rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
                workspaceFilter === ws
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)]',
              )}
            >
              {ws}
            </button>
          ))}
        </div>

        {/* Project Templates */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3 text-xs">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            <Sparkles size={12} className="text-[var(--primary)]" /> Templates:
          </span>
          {PROJECT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => handleUseTemplate(tpl)}
              className="rounded-full border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1 text-xs hover:border-[var(--primary)]"
            >
              + {tpl.name}
            </button>
          ))}
        </div>
      </Card>

      {/* Create Project */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
            placeholder="Project name..."
            className="lg:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-[var(--foreground)]"
          />
          <select
            value={workspace}
            onChange={(e) => setWorkspace(e.target.value as WorkspaceCategory)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            {WORKSPACE_CATEGORIES.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <input
            type="date"
            aria-label="Project deadline"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2"
          />
          <Button variant="primary" onClick={handleCreateProject} disabled={!name.trim()} className="text-xs">
            <Plus size={14} /> Add Project
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)..."
            className="flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5"
          />
          <div className="flex items-center gap-1.5">
            {PROJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
                className={cx(
                  'h-5 w-5 rounded-full border-2',
                  color === c ? 'border-white scale-110' : 'border-transparent',
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </Card>

      {/* Status Filter */}
      <div className="flex gap-1.5">
        {(['active', 'completed', 'archived'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={cx(
              'rounded-xl px-3 py-1.5 text-xs font-medium capitalize',
              statusFilter === st
                ? 'bg-[var(--accent-soft)] text-[var(--primary)] border border-[var(--border-hover)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
            )}
          >
            {st} ({projects.filter((p) => p.status === st).length})
          </button>
        ))}
      </div>

      {/* Projects Grid */}
      {visibleProjects.length === 0 ? (
        <Card className="p-10 text-center text-xs text-[var(--muted)] border-dashed">
          No projects in this view. Create one or pick a template above.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleProjects.map((proj) => {
            const metrics = computeProjectMetrics(proj, tasks, history);
            const projTasks = tasks.filter(
              (t) => t.project && t.project.toLowerCase() === proj.name.toLowerCase(),
            );

            return (
              <Card key={proj.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: proj.color }}
                      />
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                        {proj.workspace}
                      </span>
                      {proj.deadline && (
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          Due {proj.deadline}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-lg text-[var(--foreground)]">{proj.name}</h3>
                    {proj.description && (
                      <p className="text-xs text-[var(--foreground-secondary)]">{proj.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {proj.status === 'active' && (
                      <Button
                        variant="primary"
                        onClick={() => onStartProjectFocus(proj)}
                        className="px-2.5 py-1.5 text-[11px]"
                      >
                        <Play size={11} fill="currentColor" /> Focus
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onSaveProjects(
                          projects.map((p) =>
                            p.id === proj.id
                              ? {
                                  ...p,
                                  status: p.status === 'completed' ? 'active' : 'completed',
                                  updatedAt: Date.now(),
                                }
                              : p,
                          ),
                        )
                      }
                      title="Toggle completed"
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--primary)]"
                    >
                      <CheckCircle2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveProjects(
                          projects.map((p) =>
                            p.id === proj.id
                              ? {
                                  ...p,
                                  status: p.status === 'archived' ? 'active' : 'archived',
                                  updatedAt: Date.now(),
                                }
                              : p,
                          ),
                        )
                      }
                      title="Archive / Restore"
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      <Archive size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(proj)}
                      title="Delete project"
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:text-rose-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Progress & Focus Time */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono text-[var(--muted)]">
                    <span>
                      {metrics.completedTasks}/{metrics.totalTasks} tasks ({metrics.progressPct}%)
                    </span>
                    <span>{metrics.focusedMinutes}m focused</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--subtle-fill)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${metrics.progressPct}%`, backgroundColor: proj.color }}
                    />
                  </div>
                </div>

                {/* Quick Add Task to Project */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newTaskByProj[proj.id] || ''}
                    onChange={(e) =>
                      setNewTaskByProj((prev) => ({ ...prev, [proj.id]: e.target.value }))
                    }
                    onKeyDown={(e) => e.key === 'Enter' && handleAddProjectTask(proj)}
                    placeholder={`Add task to ${proj.name}...`}
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs"
                  />
                  <Button
                    variant="subtle"
                    onClick={() => handleAddProjectTask(proj)}
                    className="px-3 py-1.5 text-xs"
                  >
                    <Plus size={12} />
                  </Button>
                </div>

                {projTasks.length > 0 && (
                  <div className="space-y-1 max-h-28 overflow-y-auto text-xs">
                    {projTasks.slice(0, 5).map((t) => (
                      <div key={t.id} className="flex items-center justify-between text-[11px]">
                        <span className={cx('truncate', t.completed && 'line-through text-[var(--muted)]')}>
                          {t.title}
                        </span>
                        <span className="text-[10px] text-[var(--muted)]">{t.priority}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
