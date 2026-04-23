import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const goalId = searchParams.get('goalId');

  const where: Record<string, unknown> = { archivedAt: null };
  if (goalId) where.goalId = goalId;

  const projects = await prisma.project.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true } },
      goal: {
        select: {
          id: true,
          title: true,
          department: { select: { id: true, name: true, slug: true } },
        },
      },
      tasks: {
        where: { archivedAt: null },
        select: { id: true, status: true },
      },
    },
    orderBy: { endDate: 'asc' },
  });

  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const project = await prisma.project.create({
    data: {
      title: body.title,
      description: body.description || null,
      goalId: body.goalId,
      ownerId: body.ownerId,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      confidence: body.confidence || 'on_track',
    },
  });
  return NextResponse.json(project, { status: 201 });
}
