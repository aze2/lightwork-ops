import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { recomputeFromTask } from '@/lib/progress';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId');
  const ownerId = searchParams.get('ownerId');
  const status = searchParams.get('status');

  const where: Record<string, unknown> = { archivedAt: null };
  if (projectId) where.projectId = projectId;
  if (ownerId) where.ownerId = ownerId;
  if (status) where.status = status;

  const tasks = await prisma.task.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true } },
      project: {
        select: {
          id: true,
          title: true,
          goal: {
            select: {
              id: true,
              title: true,
              department: { select: { id: true, name: true, slug: true, colourHex: true } },
            },
          },
        },
      },
    },
    orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
  });

  // Reorder priority
  const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
  tasks.sort((a, b) => (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2));

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const task = await prisma.task.create({
    data: {
      title: body.title,
      description: body.description || null,
      projectId: body.projectId,
      ownerId: body.ownerId,
      status: body.status || 'todo',
      priority: body.priority || 'medium',
      weight: body.weight || 1,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      lastUpdatedAt: new Date(),
    },
  });

  await recomputeFromTask(task.id);

  return NextResponse.json(task, { status: 201 });
}
