import type { TaskPriority } from '../types';

export interface BreakdownStep {
  id: string;
  title: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  accepted: boolean;
}

export interface BreakdownResult {
  steps: BreakdownStep[];
  scheduleSuggestion: string;
  source: 'server-ai' | 'rule-based';
}

export function generateRuleBasedBreakdown(
  taskTitle: string,
  smallerMode = false,
): BreakdownResult {
  const lower = taskTitle.toLowerCase();
  const stepMin = smallerMode ? 15 : 25;

  let rawSteps: { title: string; minutes: number; priority: TaskPriority }[] = [];

  if (lower.includes('exam') || lower.includes('study') || lower.includes('test')) {
    rawSteps = [
      { title: `Outline core topics for "${taskTitle}"`, minutes: smallerMode ? 15 : 20, priority: 'high' },
      { title: 'Review foundational concepts and definitions', minutes: stepMin, priority: 'high' },
      { title: 'Solve targeted practice problems', minutes: smallerMode ? 20 : 35, priority: 'high' },
      { title: 'Review mistakes and weak areas', minutes: smallerMode ? 15 : 20, priority: 'medium' },
      { title: 'Complete a timed mini mock check', minutes: stepMin, priority: 'medium' },
    ];
  } else if (
    lower.includes('code') ||
    lower.includes('build') ||
    lower.includes('implement') ||
    lower.includes('app') ||
    lower.includes('project')
  ) {
    rawSteps = [
      { title: `Clarify scope & acceptance criteria for "${taskTitle}"`, minutes: 15, priority: 'high' },
      { title: 'Set up data model or component skeleton', minutes: stepMin, priority: 'high' },
      { title: 'Implement core functionality', minutes: smallerMode ? 20 : 40, priority: 'high' },
      { title: 'Test edge cases and fix issues', minutes: stepMin, priority: 'medium' },
      { title: 'Final cleanup and verification', minutes: 15, priority: 'low' },
    ];
  } else if (
    lower.includes('write') ||
    lower.includes('essay') ||
    lower.includes('report') ||
    lower.includes('read') ||
    lower.includes('research')
  ) {
    rawSteps = [
      { title: `Gather references and outline "${taskTitle}"`, minutes: 15, priority: 'high' },
      { title: 'Draft the first section without editing', minutes: stepMin, priority: 'high' },
      { title: 'Complete main body / reading notes', minutes: smallerMode ? 20 : 30, priority: 'medium' },
      { title: 'Revise for clarity and tighten conclusion', minutes: 20, priority: 'medium' },
    ];
  } else {
    rawSteps = [
      { title: `Define the concrete outcome for "${taskTitle}"`, minutes: 15, priority: 'high' },
      { title: 'Complete the first small visible milestone', minutes: stepMin, priority: 'high' },
      { title: 'Work through the main body of the task', minutes: smallerMode ? 20 : 30, priority: 'medium' },
      { title: 'Review, polish, and wrap up', minutes: 15, priority: 'low' },
    ];
  }

  const steps: BreakdownStep[] = rawSteps.map((s, idx) => ({
    id: `step-${Date.now()}-${idx}`,
    title: s.title,
    estimatedMinutes: s.minutes,
    priority: s.priority,
    accepted: true,
  }));

  const totalMin = steps.reduce((sum, s) => sum + s.estimatedMinutes, 0);
  return {
    steps,
    scheduleSuggestion: `Estimated ${totalMin}m total across ${steps.length} steps. Spread across 2–3 focus blocks with 5m breaks.`,
    source: 'rule-based',
  };
}

/**
 * Optional secure server-side AI task breakdown. Never exposes API keys in frontend code.
 * Gracefully falls back to deterministic rule-based breakdown on timeout/error/rate-limit.
 */
export async function generateTaskBreakdown(
  taskTitle: string,
  smallerMode = false,
): Promise<BreakdownResult> {
  const endpoint = (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_AI_BREAKDOWN_ENDPOINT;

  if (!endpoint) {
    return generateRuleBasedBreakdown(taskTitle, smallerMode);
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ taskTitle, smallerMode }),
    });
    window.clearTimeout(timeout);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      steps?: { title?: string; estimatedMinutes?: number; priority?: TaskPriority }[];
      scheduleSuggestion?: string;
    };

    if (Array.isArray(data?.steps) && data.steps.length > 0) {
      const validSteps: BreakdownStep[] = data.steps
        .filter((s) => s && typeof s.title === 'string' && s.title.trim())
        .slice(0, 8)
        .map((s, idx) => ({
          id: `step-ai-${Date.now()}-${idx}`,
          title: String(s.title).trim(),
          estimatedMinutes: Math.max(5, Math.min(120, Number(s.estimatedMinutes) || 25)),
          priority:
            s.priority === 'high' || s.priority === 'medium' || s.priority === 'low'
              ? s.priority
              : 'medium',
          accepted: true,
        }));

      if (validSteps.length > 0) {
        return {
          steps: validSteps,
          scheduleSuggestion:
            data.scheduleSuggestion ||
            `Suggested ${validSteps.length} steps (${validSteps.reduce((a, b) => a + b.estimatedMinutes, 0)}m total).`,
          source: 'server-ai',
        };
      }
    }
  } catch {
    /* Fall back cleanly to rule-based breakdown */
  }

  return generateRuleBasedBreakdown(taskTitle, smallerMode);
}
