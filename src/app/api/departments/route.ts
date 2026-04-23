import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const departments = await prisma.department.findMany({
    where: { archivedAt: null },
    include: {
      head: { select: { id: true, name: true } },
      goals: {
        where: { archivedAt: null },
        include: {
          projects: {
            where: { archivedAt: null },
            include: {
              tasks: {
                where: { archivedAt: null },
                select: { id: true, status: true, dueDate: true },
              },
            },
          },
        },
      },
      _count: { select: { members: true } },
    },
    orderBy: { name: 'asc' },
  });

  const result = departments.map((dept) => {
    const allTasks = dept.goals.flatMap((g) =>
      g.projects.flatMap((p) => p.tasks)
    );
    const totalTasks = allTasks.length;
    const doneTasks = allTasks.filter((t) => t.status === 'done').length;
    const blockedTasks = allTasks.filter((t) => t.status === 'blocked').length;
    const overdueTasks = allTasks.filter(
      (t) => t.dueDate && t.dueDate < new Date() && t.status !== 'done'
    ).length;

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
      id: dept.id,
      slug: dept.slug,
      name: dept.name,
      description: dept.description,
      colourHex: dept.colourHex,
      head: dept.head,
      memberCount: dept._count.members,
      goalProgress: Math.round(goalProgress),
      confidence: worstConfidence,
      totalTasks,
      doneTasks,
      blockedTasks,
      overdueTasks,
      goals: dept.goals.map((g) => ({
        id: g.id,
        title: g.title,
        progressPct: g.progressPct,
        confidence: g.confidence,
      })),
    };
  });

  return NextResponse.json(result);
}
