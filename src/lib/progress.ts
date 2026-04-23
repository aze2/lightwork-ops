import { prisma } from './db';

// Task progress: 100 if done, 0 otherwise
export function taskProgress(status: string): number {
  return status === 'done' ? 100 : 0;
}

// Project progress: weighted average of tasks
export async function computeProjectProgress(projectId: string): Promise<number> {
  const tasks = await prisma.task.findMany({
    where: { projectId, archivedAt: null },
    select: { status: true, weight: true },
  });
  if (tasks.length === 0) return 0;
  const totalWeight = tasks.reduce((sum, t) => sum + t.weight, 0);
  if (totalWeight === 0) return 0;
  const weightedProgress = tasks.reduce(
    (sum, t) => sum + t.weight * taskProgress(t.status),
    0
  );
  return Math.round((weightedProgress / totalWeight) * 100) / 100;
}

// Goal progress: weighted average of projects (equal weights)
export async function computeGoalProgress(goalId: string): Promise<number> {
  const projects = await prisma.project.findMany({
    where: { goalId, archivedAt: null },
    select: { progressPct: true },
  });
  if (projects.length === 0) return 0;
  const avg = projects.reduce((sum, p) => sum + p.progressPct, 0) / projects.length;
  return Math.round(avg * 100) / 100;
}

// Key Result progress
export async function computeKeyResultProgress(krId: string): Promise<number> {
  const kr = await prisma.keyResult.findUnique({
    where: { id: krId },
    include: {
      goalLinks: {
        include: { goal: { select: { progressPct: true } } },
      },
    },
  });
  if (!kr) return 0;

  if (kr.rollupMode === 'metric') {
    const range = kr.targetValue - kr.startValue;
    if (range === 0) return kr.currentValue >= kr.targetValue ? 100 : 0;
    const progress = ((kr.currentValue - kr.startValue) / range) * 100;
    return Math.round(Math.max(0, Math.min(100, progress)) * 100) / 100;
  }

  // goal_rollup mode
  const links = kr.goalLinks;
  if (links.length === 0) return 0;
  const totalWeight = links.reduce((sum, l) => sum + l.weight, 0);
  if (totalWeight === 0) return 0;
  const weightedProgress = links.reduce(
    (sum, l) => sum + l.weight * l.goal.progressPct,
    0
  );
  return Math.round((weightedProgress / totalWeight) * 100) / 100;
}

// Objective progress: weighted average of KRs
export async function computeObjectiveProgress(objectiveId: string): Promise<number> {
  const krs = await prisma.keyResult.findMany({
    where: { objectiveId, archivedAt: null },
    select: { progressPct: true, weight: true },
  });
  if (krs.length === 0) return 0;
  const totalWeight = krs.reduce((sum, kr) => sum + kr.weight, 0);
  if (totalWeight === 0) return 0;
  const weightedProgress = krs.reduce(
    (sum, kr) => sum + kr.weight * kr.progressPct,
    0
  );
  return Math.round((weightedProgress / totalWeight) * 100) / 100;
}

// Recompute everything from a task upward
export async function recomputeFromTask(taskId: string): Promise<void> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: {
          goal: {
            include: {
              keyResultLinks: { include: { keyResult: true } },
            },
          },
        },
      },
    },
  });
  if (!task) return;

  // Recompute project
  const projectProgress = await computeProjectProgress(task.projectId);
  await prisma.project.update({
    where: { id: task.projectId },
    data: { progressPct: projectProgress },
  });

  // Recompute goal
  const goalProgress = await computeGoalProgress(task.project.goalId);
  await prisma.goal.update({
    where: { id: task.project.goalId },
    data: { progressPct: goalProgress },
  });

  // Recompute linked KRs
  const krLinks = task.project.goal.keyResultLinks;
  for (const link of krLinks) {
    const krProgress = await computeKeyResultProgress(link.keyResultId);
    await prisma.keyResult.update({
      where: { id: link.keyResultId },
      data: { progressPct: krProgress },
    });

    // Recompute objective
    const objProgress = await computeObjectiveProgress(link.keyResult.objectiveId);
    await prisma.objective.update({
      where: { id: link.keyResult.objectiveId },
      data: { progressPct: objProgress },
    });
  }
}

// Recompute all progress from scratch (useful for seeding)
export async function recomputeAllProgress(): Promise<void> {
  // 1. Recompute all projects
  const projects = await prisma.project.findMany({ where: { archivedAt: null } });
  for (const project of projects) {
    const progress = await computeProjectProgress(project.id);
    await prisma.project.update({
      where: { id: project.id },
      data: { progressPct: progress },
    });
  }

  // 2. Recompute all goals
  const goals = await prisma.goal.findMany({ where: { archivedAt: null } });
  for (const goal of goals) {
    const progress = await computeGoalProgress(goal.id);
    await prisma.goal.update({
      where: { id: goal.id },
      data: { progressPct: progress },
    });
  }

  // 3. Recompute all KRs
  const krs = await prisma.keyResult.findMany({ where: { archivedAt: null } });
  for (const kr of krs) {
    const progress = await computeKeyResultProgress(kr.id);
    await prisma.keyResult.update({
      where: { id: kr.id },
      data: { progressPct: progress },
    });
  }

  // 4. Recompute all objectives
  const objectives = await prisma.objective.findMany({ where: { archivedAt: null } });
  for (const obj of objectives) {
    const progress = await computeObjectiveProgress(obj.id);
    await prisma.objective.update({
      where: { id: obj.id },
      data: { progressPct: progress },
    });
  }
}
