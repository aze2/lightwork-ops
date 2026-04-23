import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { recomputeFromTask } from '@/lib/progress';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const updateData: Record<string, unknown> = {
    lastUpdatedAt: new Date(),
  };

  if (body.status !== undefined) {
    updateData.status = body.status;
    if (body.status === 'done') {
      updateData.completedAt = new Date();
    } else {
      updateData.completedAt = null;
    }
    if (body.status === 'blocked' && body.blockedReason) {
      updateData.blockedReason = body.blockedReason;
    }
    if (body.status !== 'blocked') {
      updateData.blockedReason = null;
    }
  }

  if (body.title !== undefined) updateData.title = body.title;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.priority !== undefined) updateData.priority = body.priority;
  if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (body.ownerId !== undefined) updateData.ownerId = body.ownerId;
  if (body.weight !== undefined) updateData.weight = body.weight;

  const task = await prisma.task.update({
    where: { id },
    data: updateData,
  });

  // Recompute progress up the chain
  await recomputeFromTask(id);

  // Return updated task with project/goal context
  const updated = await prisma.task.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true } },
      project: {
        select: {
          id: true,
          title: true,
          progressPct: true,
          goal: {
            select: {
              id: true,
              title: true,
              progressPct: true,
              department: { select: { id: true, name: true, slug: true } },
              keyResultLinks: {
                include: {
                  keyResult: {
                    select: {
                      id: true,
                      title: true,
                      progressPct: true,
                      objective: {
                        select: { id: true, title: true, progressPct: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.task.update({
    where: { id },
    data: { archivedAt: new Date() },
  });
  await recomputeFromTask(id);
  return NextResponse.json({ ok: true });
}
