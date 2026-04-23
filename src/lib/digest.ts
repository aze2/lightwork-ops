import { prisma } from './db';
import { generateDigest } from './claude';
import { subDays, addDays, format } from 'date-fns';

export interface DigestContext {
  period: { start: string; end: string };
  departments: {
    name: string;
    slug: string;
    goalProgress: number;
    goalConfidence: string;
    completedTasks: { title: string; completedAt: string; owner: string }[];
    slippedTasks: { title: string; dueDate: string; owner: string; status: string }[];
    upcomingDeadlines: { title: string; dueDate: string; owner: string }[];
    blockedTasks: { title: string; reason: string; owner: string }[];
    riskFlags: { detail: string; severity: string }[];
  }[];
  companyObjective: {
    title: string;
    progress: number;
    confidence: string;
    keyResults: { title: string; progress: number; confidence: string }[];
  } | null;
}

export async function buildDigestContext(
  periodStart?: Date,
  periodEnd?: Date
): Promise<DigestContext> {
  const end = periodEnd || new Date();
  const start = periodStart || subDays(end, 7);
  const nextWeek = addDays(end, 7);

  const departments = await prisma.department.findMany({
    where: { archivedAt: null },
    include: {
      goals: {
        where: { archivedAt: null },
        include: {
          projects: {
            where: { archivedAt: null },
            include: {
              tasks: {
                where: { archivedAt: null },
                include: { owner: { select: { name: true } } },
              },
            },
          },
        },
      },
    },
  });

  const deptContexts = departments.map((dept) => {
    const allTasks = dept.goals.flatMap((g) =>
      g.projects.flatMap((p) => p.tasks)
    );

    const completedTasks = allTasks
      .filter(
        (t) =>
          t.status === 'done' &&
          t.completedAt &&
          t.completedAt >= start &&
          t.completedAt <= end
      )
      .map((t) => ({
        title: t.title,
        completedAt: format(t.completedAt!, 'yyyy-MM-dd'),
        owner: t.owner.name,
      }));

    const slippedTasks = allTasks
      .filter(
        (t) =>
          t.dueDate &&
          t.dueDate < end &&
          t.status !== 'done'
      )
      .map((t) => ({
        title: t.title,
        dueDate: format(t.dueDate!, 'yyyy-MM-dd'),
        owner: t.owner.name,
        status: t.status,
      }));

    const upcomingDeadlines = allTasks
      .filter(
        (t) =>
          t.dueDate &&
          t.dueDate >= end &&
          t.dueDate <= nextWeek &&
          t.status !== 'done'
      )
      .map((t) => ({
        title: t.title,
        dueDate: format(t.dueDate!, 'yyyy-MM-dd'),
        owner: t.owner.name,
      }));

    const blockedTasks = allTasks
      .filter((t) => t.status === 'blocked')
      .map((t) => ({
        title: t.title,
        reason: t.blockedReason || 'No reason given',
        owner: t.owner.name,
      }));

    const goalProgress =
      dept.goals.length > 0
        ? dept.goals.reduce((s, g) => s + g.progressPct, 0) / dept.goals.length
        : 0;

    const worstConfidence = dept.goals.reduce((worst, g) => {
      if (g.confidence === 'off_track') return 'off_track';
      if (g.confidence === 'at_risk' && worst !== 'off_track') return 'at_risk';
      return worst;
    }, 'on_track' as string);

    return {
      name: dept.name,
      slug: dept.slug,
      goalProgress: Math.round(goalProgress),
      goalConfidence: worstConfidence,
      completedTasks,
      slippedTasks,
      upcomingDeadlines,
      blockedTasks,
      riskFlags: [],
    };
  });

  // Company objective
  const objective = await prisma.objective.findFirst({
    where: { archivedAt: null },
    orderBy: { createdAt: 'desc' },
    include: {
      keyResults: {
        where: { archivedAt: null },
        select: { title: true, progressPct: true, confidence: true },
      },
    },
  });

  return {
    period: {
      start: format(start, 'yyyy-MM-dd'),
      end: format(end, 'yyyy-MM-dd'),
    },
    departments: deptContexts,
    companyObjective: objective
      ? {
          title: objective.title,
          progress: Math.round(objective.progressPct),
          confidence: objective.confidence,
          keyResults: objective.keyResults.map((kr) => ({
            title: kr.title,
            progress: Math.round(kr.progressPct),
            confidence: kr.confidence,
          })),
        }
      : null,
  };
}

export async function createDigest(
  generatedById: string,
  periodStart?: Date,
  periodEnd?: Date,
  departmentId?: string
) {
  const context = await buildDigestContext(periodStart, periodEnd);
  const contextJson = JSON.stringify(context, null, 2);

  const result = await generateDigest(contextJson);

  const bodyMd = result?.body || generateFallbackDigest(context);
  const modelUsed = result?.model || 'fallback';
  const tokenUsage = result?.tokens || 0;

  const digest = await prisma.digest.create({
    data: {
      digestType: 'weekly',
      periodStart: periodStart || subDays(new Date(), 7),
      periodEnd: periodEnd || new Date(),
      departmentId: departmentId || null,
      generatedById,
      bodyMd,
      contextJson,
      modelUsed,
      tokenUsage,
    },
  });

  return digest;
}

function generateFallbackDigest(context: DigestContext): string {
  let md = `# Weekly Operations Digest\n\n`;
  md += `**Period:** ${context.period.start} to ${context.period.end}\n\n`;

  if (context.companyObjective) {
    md += `## Company Objective: ${context.companyObjective.title}\n`;
    md += `**Progress:** ${context.companyObjective.progress}% | **Confidence:** ${context.companyObjective.confidence.replace('_', ' ')}\n\n`;
  }

  for (const dept of context.departments) {
    md += `## ${dept.name}\n`;
    md += `- ✅ **Shipped:** ${dept.completedTasks.length > 0 ? dept.completedTasks.map((t) => t.title).join(', ') : 'Nothing completed this period'}\n`;
    md += `- ⚠️ **At risk:** ${dept.slippedTasks.length > 0 ? dept.slippedTasks.map((t) => `${t.title} (${t.status})`).join(', ') : 'Nothing flagged'}${dept.blockedTasks.length > 0 ? '; Blocked: ' + dept.blockedTasks.map((t) => t.title).join(', ') : ''}\n`;
    md += `- 📅 **Next week:** ${dept.upcomingDeadlines.length > 0 ? dept.upcomingDeadlines.map((t) => `${t.title} (due ${t.dueDate})`).join(', ') : 'No upcoming deadlines'}\n\n`;
  }

  md += `## 🎯 Priorities for the Founder's Associate\n\n`;
  md += `*Configure ANTHROPIC_API_KEY for AI-generated priorities.*\n`;

  return md;
}
