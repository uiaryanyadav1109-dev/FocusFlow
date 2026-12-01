import type { ProjectItem, SessionRecord, TaskItem, WorkspaceCategory } from '../types';
import { MIN } from '../utils/analytics';

export const WORKSPACE_CATEGORIES: WorkspaceCategory[] = [
  'College',
  'Personal',
  'Projects',
  'Career',
  'Learning',
];

export const PROJECT_COLORS = [
  '#34d399',
  '#6366f1',
  '#38bdf8',
  '#fbbf24',
  '#fb7185',
  '#a78bfa',
];

export const PROJECT_TEMPLATES: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Course / Exam Prep',
    description: 'Structured study milestones and practice sets.',
    workspace: 'College',
    color: '#6366f1',
    priority: 'high',
    status: 'active',
    milestones: [
      { id: 'm1', title: 'Complete syllabus notes', completed: false },
      { id: 'm2', title: 'Finish practice problems', completed: false },
    ],
  },
  {
    name: 'Software Feature Build',
    description: 'Design, implement, test, and ship a focused milestone.',
    workspace: 'Projects',
    color: '#34d399',
    priority: 'high',
    status: 'active',
    milestones: [
      { id: 'm1', title: 'Architecture & core logic', completed: false },
      { id: 'm2', title: 'Tests & verification', completed: false },
    ],
  },
  {
    name: 'Career Portfolio & Applications',
    description: 'Resume polish, portfolio projects, and interview prep.',
    workspace: 'Career',
    color: '#38bdf8',
    priority: 'medium',
    status: 'active',
    milestones: [
      { id: 'm1', title: 'Update resume & case studies', completed: false },
    ],
  },
];

export interface ProjectMetrics {
  totalTasks: number;
  completedTasks: number;
  progressPct: number;
  focusedMinutes: number;
}

export function computeProjectMetrics(
  project: ProjectItem,
  tasks: TaskItem[],
  history: SessionRecord[],
): ProjectMetrics {
  const projectTasks = tasks.filter(
    (t) => t.project && t.project.toLowerCase() === project.name.toLowerCase(),
  );
  const completedTasks = projectTasks.filter((t) => t.completed).length;
  const progressPct =
    projectTasks.length > 0 ? Math.round((completedTasks / projectTasks.length) * 100) : 0;

  const taskTitles = new Set(projectTasks.map((t) => t.title.toLowerCase()));
  const focusedMs = history
    .filter(
      (r) =>
        r.goal.toLowerCase().includes(project.name.toLowerCase()) ||
        taskTitles.has(r.goal.toLowerCase()),
    )
    .reduce((sum, r) => sum + r.focusedMs, 0);

  return {
    totalTasks: projectTasks.length,
    completedTasks,
    progressPct,
    focusedMinutes: Math.round(focusedMs / MIN),
  };
}
