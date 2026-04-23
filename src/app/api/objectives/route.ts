import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const objectives = await prisma.objective.findMany({
    where: { archivedAt: null },
    include: {
      owner: { select: { id: true, name: true } },
      keyResults: {
        where: { archivedAt: null },
        include: {
          owner: { select: { id: true, name: true } },
          goalLinks: {
            include: {
              goal: {
                include: {
                  department: { select: { id: true, name: true, slug: true, colourHex: true } },
                  owner: { select: { id: true, name: true } },
                  projects: {
                    where: { archivedAt: null },
                    include: {
                      owner: { select: { id: true, name: true } },
                      tasks: {
                        where: { archivedAt: null },
                        include: {
                          owner: { select: { id: true, name: true } },
                        },
                        orderBy: { dueDate: 'asc' },
                      },
                    },
                    orderBy: { endDate: 'asc' },
                  },
                },
              },
            },
          },
        },
        orderBy: { weight: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(objectives);
}
