import { NextResponse } from 'next/server';
import { computeRisks } from '@/lib/risk';
import { prisma } from '@/lib/db';

export async function GET() {
  // Compute fresh risks
  const computedRisks = await computeRisks();

  // Get stored risks for snooze/resolve status
  const storedRisks = await prisma.riskFlag.findMany({
    where: { status: { in: ['open', 'snoozed'] } },
  });

  // Merge: if a stored risk is snoozed and matches a computed risk, mark as snoozed
  const snoozedMap = new Map<string, { snoozedUntil: Date | null; status: string; aiRecommendation: string | null }>();
  for (const sr of storedRisks) {
    const key = `${sr.entityType}:${sr.entityId}:${sr.reasonCode}`;
    snoozedMap.set(key, {
      snoozedUntil: sr.snoozedUntil,
      status: sr.status,
      aiRecommendation: sr.aiRecommendation,
    });
  }

  const now = new Date();
  const enrichedRisks = computedRisks.map((risk) => {
    const key = `${risk.entityType}:${risk.entityId}:${risk.reasonCode}`;
    const stored = snoozedMap.get(key);

    let status = 'open';
    let aiRecommendation = stored?.aiRecommendation || null;

    if (stored) {
      if (stored.status === 'snoozed' && stored.snoozedUntil && stored.snoozedUntil > now) {
        status = 'snoozed';
      } else if (stored.status === 'resolved') {
        status = 'resolved';
      }
    }

    return { ...risk, status, aiRecommendation };
  });

  // Only return non-snoozed, non-resolved
  const activeRisks = enrichedRisks.filter((r) => r.status === 'open');

  return NextResponse.json(activeRisks);
}
