import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const departmentId = searchParams.get('departmentId');

  const where: Record<string, unknown> = { archivedAt: null };
  if (departmentId) where.departmentId = departmentId;

  const goals = await prisma.goal.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true } },
      department: { select: { id: true, name: true, slug: true, colourHex: true } },
      projects: {
        where: { archivedAt: null },
        include: {
          owner: { select: { id: true, name: true } },
          _count: { select: { tasks: true } },
        },
      },
      keyResultLinks: {
        include: {
          keyResult: { select: { id: true, title: true } },
        },
      },
    },
    orderBy: { endDate: 'asc' },
  });

  return NextResponse.json(goals);
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;

  const goal = await prisma.goal.update({
    where: { id },
    data: {
      ...data,
      lastUpdatedAt: new Date(),
    },
  });

  return NextResponse.json(goal);
}
