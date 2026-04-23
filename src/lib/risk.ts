import { prisma } from './db';

export type RiskSeverity = 'info' | 'warning' | 'critical';
export type ReasonCode =
  | 'DEADLINE_APPROACHING'
  | 'OVERDUE_TASK'
  | 'BLOCKED_TASK'
  | 'STALE_TASK'
  | 'OWNER_CONFIDENCE_LOW'
  | 'PROGRESS_PACING_BEHIND'
  | 'HIGH_BLOCKED_RATIO'
  | 'STALE_UPDATE';

export interface ComputedRisk {
  entityType: string;
  entityId: string;
  entityTitle: string;
  severity: RiskSeverity;
  reasonCode: ReasonCode;
  reasonDetail: string;
  departmentId: string | null;
  ownerName?: string;
}

function daysBetween(a: Date, b: Date): number {
  return (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24);
}

function elapsedTimePct(start: Date, end: Date, now: Date): number {
  const total = end.getTime() - start.getTime();
  if (total <= 0) return 100;
  const elapsed = now.getTime() - start.getTime();
  return Math.max(0, Math.min(100, (elapsed / total) * 100));
}

export async function computeRisks(): Promise<ComputedRisk[]> {
  const now = new Date();
  const risks: ComputedRisk[] = [];

  // ---- TASK-LEVEL RISKS ----
  const tasks = await prisma.task.findMany({
    where: { archivedAt: null, status: { not: 'done' } },
    include: {
      owner: { select: { name: true } },
      project: {
        select: {
          goal: { select: { departmentId: true } },
        },
      },
    },
  });

  for (const task of tasks) {
    const deptId = task.project.goal.departmentId;

    // OVERDUE_TASK
    if (task.dueDate && task.dueDate < now) {
      risks.push({
        entityType: 'task',
        entityId: task.id,
        entityTitle: task.title,
        severity: 'critical',
        reasonCode: 'OVERDUE_TASK',
        reasonDetail: `Task "${task.title}" was due ${Math.floor(daysBetween(task.dueDate, now))} day(s) ago and is not done.`,
        departmentId: deptId,
        ownerName: task.owner.name,
      });
    }
    // DEADLINE_APPROACHING
    else if (task.dueDate && daysBetween(now, task.dueDate) <= 3 && daysBetween(now, task.dueDate) >= 0) {
      risks.push({
        entityType: 'task',
        entityId: task.id,
        entityTitle: task.title,
        severity: 'warning',
        reasonCode: 'DEADLINE_APPROACHING',
        reasonDetail: `Task "${task.title}" is due in ${Math.ceil(daysBetween(now, task.dueDate))} day(s).`,
        departmentId: deptId,
        ownerName: task.owner.name,
      });
    }

    // BLOCKED_TASK
    if (task.status === 'blocked') {
      const lastUpdate = task.lastUpdatedAt || task.updatedAt;
      const blockedDays = daysBetween(lastUpdate, now);
      if (blockedDays > 5) {
        risks.push({
          entityType: 'task',
          entityId: task.id,
          entityTitle: task.title,
          severity: 'critical',
          reasonCode: 'BLOCKED_TASK',
          reasonDetail: `Task "${task.title}" has been blocked for ${Math.floor(blockedDays)} days. Reason: ${task.blockedReason || 'Not specified'}.`,
          departmentId: deptId,
          ownerName: task.owner.name,
        });
      } else if (blockedDays > 2) {
        risks.push({
          entityType: 'task',
          entityId: task.id,
          entityTitle: task.title,
          severity: 'warning',
          reasonCode: 'BLOCKED_TASK',
          reasonDetail: `Task "${task.title}" has been blocked for ${Math.floor(blockedDays)} days. Reason: ${task.blockedReason || 'Not specified'}.`,
          departmentId: deptId,
          ownerName: task.owner.name,
        });
      }
    }

    // STALE_TASK
    if (task.dueDate && daysBetween(now, task.dueDate) <= 14) {
      const lastUpdate = task.lastUpdatedAt || task.updatedAt;
      if (daysBetween(lastUpdate, now) > 7) {
        risks.push({
          entityType: 'task',
          entityId: task.id,
          entityTitle: task.title,
          severity: 'warning',
          reasonCode: 'STALE_TASK',
          reasonDetail: `Task "${task.title}" hasn't been updated in ${Math.floor(daysBetween(lastUpdate, now))} days, due ${task.dueDate < now ? 'overdue' : `in ${Math.ceil(daysBetween(now, task.dueDate))} days`}.`,
          departmentId: deptId,
          ownerName: task.owner.name,
        });
      }
    }
  }

  // ---- PROJECT-LEVEL RISKS ----
  const projects = await prisma.project.findMany({
    where: { archivedAt: null },
    include: {
      owner: { select: { name: true } },
      goal: { select: { departmentId: true } },
      tasks: { where: { archivedAt: null }, select: { status: true } },
    },
  });

  for (const project of projects) {
    const deptId = project.goal.departmentId;

    // OWNER_CONFIDENCE_LOW
    if (project.confidence === 'at_risk') {
      risks.push({
        entityType: 'project',
        entityId: project.id,
        entityTitle: project.title,
        severity: 'warning',
        reasonCode: 'OWNER_CONFIDENCE_LOW',
        reasonDetail: `Project "${project.title}" flagged as at-risk by owner.`,
        departmentId: deptId,
        ownerName: project.owner.name,
      });
    } else if (project.confidence === 'off_track') {
      risks.push({
        entityType: 'project',
        entityId: project.id,
        entityTitle: project.title,
        severity: 'critical',
        reasonCode: 'OWNER_CONFIDENCE_LOW',
        reasonDetail: `Project "${project.title}" flagged as off-track by owner.`,
        departmentId: deptId,
        ownerName: project.owner.name,
      });
    }

    // PROGRESS_PACING_BEHIND
    const elapsed = elapsedTimePct(project.startDate, project.endDate, now);
    if (elapsed - project.progressPct >= 20) {
      risks.push({
        entityType: 'project',
        entityId: project.id,
        entityTitle: project.title,
        severity: 'warning',
        reasonCode: 'PROGRESS_PACING_BEHIND',
        reasonDetail: `Project "${project.title}" at ${Math.round(project.progressPct)}% but ${Math.round(elapsed)}% of time elapsed (${Math.round(elapsed - project.progressPct)}-point gap).`,
        departmentId: deptId,
        ownerName: project.owner.name,
      });
    }

    // HIGH_BLOCKED_RATIO
    if (project.tasks.length > 0) {
      const blockedCount = project.tasks.filter(t => t.status === 'blocked').length;
      if (blockedCount / project.tasks.length > 0.5) {
        risks.push({
          entityType: 'project',
          entityId: project.id,
          entityTitle: project.title,
          severity: 'critical',
          reasonCode: 'HIGH_BLOCKED_RATIO',
          reasonDetail: `${blockedCount} of ${project.tasks.length} tasks in "${project.title}" are blocked.`,
          departmentId: deptId,
          ownerName: project.owner.name,
        });
      }
    }
  }

  // ---- GOAL-LEVEL RISKS ----
  const goals = await prisma.goal.findMany({
    where: { archivedAt: null },
    include: { owner: { select: { name: true } } },
  });

  for (const goal of goals) {
    if (goal.confidence === 'at_risk') {
      risks.push({
        entityType: 'goal',
        entityId: goal.id,
        entityTitle: goal.title,
        severity: 'warning',
        reasonCode: 'OWNER_CONFIDENCE_LOW',
        reasonDetail: `Goal "${goal.title}" flagged as at-risk by owner.`,
        departmentId: goal.departmentId,
        ownerName: goal.owner.name,
      });
    } else if (goal.confidence === 'off_track') {
      risks.push({
        entityType: 'goal',
        entityId: goal.id,
        entityTitle: goal.title,
        severity: 'critical',
        reasonCode: 'OWNER_CONFIDENCE_LOW',
        reasonDetail: `Goal "${goal.title}" flagged as off-track by owner.`,
        departmentId: goal.departmentId,
        ownerName: goal.owner.name,
      });
    }

    const elapsed = elapsedTimePct(goal.startDate, goal.endDate, now);
    if (elapsed - goal.progressPct >= 20) {
      risks.push({
        entityType: 'goal',
        entityId: goal.id,
        entityTitle: goal.title,
        severity: 'warning',
        reasonCode: 'PROGRESS_PACING_BEHIND',
        reasonDetail: `Goal "${goal.title}" at ${Math.round(goal.progressPct)}% but ${Math.round(elapsed)}% of time elapsed.`,
        departmentId: goal.departmentId,
        ownerName: goal.owner.name,
      });
    }
  }

  // ---- KR-LEVEL RISKS ----
  const krs = await prisma.keyResult.findMany({
    where: { archivedAt: null },
    include: {
      owner: { select: { name: true } },
      objective: { select: { startDate: true, endDate: true } },
    },
  });

  for (const kr of krs) {
    if (kr.confidence === 'at_risk') {
      risks.push({
        entityType: 'key_result',
        entityId: kr.id,
        entityTitle: kr.title,
        severity: 'warning',
        reasonCode: 'OWNER_CONFIDENCE_LOW',
        reasonDetail: `Key Result "${kr.title}" flagged as at-risk by owner.`,
        departmentId: null,
        ownerName: kr.owner.name,
      });
    } else if (kr.confidence === 'off_track') {
      risks.push({
        entityType: 'key_result',
        entityId: kr.id,
        entityTitle: kr.title,
        severity: 'critical',
        reasonCode: 'OWNER_CONFIDENCE_LOW',
        reasonDetail: `Key Result "${kr.title}" flagged as off-track by owner.`,
        departmentId: null,
        ownerName: kr.owner.name,
      });
    }

    const elapsed = elapsedTimePct(kr.objective.startDate, kr.objective.endDate, now);
    if (elapsed - kr.progressPct >= 20) {
      risks.push({
        entityType: 'key_result',
        entityId: kr.id,
        entityTitle: kr.title,
        severity: 'warning',
        reasonCode: 'PROGRESS_PACING_BEHIND',
        reasonDetail: `KR "${kr.title}" at ${Math.round(kr.progressPct)}% but ${Math.round(elapsed)}% of time elapsed.`,
        departmentId: null,
        ownerName: kr.owner.name,
      });
    }
  }

  // Sort by severity (critical first)
  const severityOrder: Record<string, number> = { critical: 0, warning: 1, info: 2 };
  risks.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return risks;
}
