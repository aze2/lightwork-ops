import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { createDigest } from '@/lib/digest';

export async function GET() {
  const digests = await prisma.digest.findMany({
    include: {
      generatedBy: { select: { id: true, name: true } },
      department: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  return NextResponse.json(digests);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { generatedById, periodStart, periodEnd, departmentId } = body;

  if (!generatedById) {
    return NextResponse.json({ error: 'generatedById is required' }, { status: 400 });
  }

  try {
    const digest = await createDigest(
      generatedById,
      periodStart ? new Date(periodStart) : undefined,
      periodEnd ? new Date(periodEnd) : undefined,
      departmentId
    );

    return NextResponse.json(digest, { status: 201 });
  } catch (error) {
    console.error('Digest generation failed:', error);
    return NextResponse.json(
      { error: 'Digest generation failed' },
      { status: 500 }
    );
  }
}
