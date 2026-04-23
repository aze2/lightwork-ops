import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

interface SeedData {
  departments: Array<{
    id: string; slug: string; name: string; description: string;
    head_user_id: string; colour_hex: string;
  }>;
  users: Array<{
    id: string; email: string; name: string; role: string;
    department_id: string; avatar_url?: string | null;
  }>;
  objectives: Array<{
    id: string; title: string; description: string; quarter: string;
    owner_id: string; start_date: string; end_date: string; confidence?: string;
  }>;
  key_results: Array<{
    id: string; objective_id: string; title: string; description: string;
    metric_type: string; unit: string; start_value: number; target_value: number;
    current_value: number; weight?: number; owner_id: string;
    rollup_mode?: string; confidence?: string;
  }>;
  goals: Array<{
    id: string; title: string; description: string; department_id: string;
    owner_id: string; start_date: string; end_date: string; confidence?: string;
  }>;
  goal_key_results: Array<{
    goal_id: string; key_result_id: string; weight?: number;
  }>;
  projects: Array<{
    id: string; goal_id: string; title: string; description: string;
    owner_id: string; start_date: string; end_date: string; confidence?: string;
  }>;
  tasks: Array<{
    id: string; project_id: string; title: string; description?: string;
    owner_id: string; status?: string; priority?: string; weight?: number;
    due_date?: string; completed_at?: string; blocked_reason?: string;
  }>;
  updates: Array<{
    id: string; author_id: string; objective_id?: string; key_result_id?: string;
    goal_id?: string; project_id?: string; task_id?: string;
    confidence?: string; body: string; created_at: string;
  }>;
  risk_flags: Array<{
    id: string; entity_type: string; entity_id: string; severity: string;
    status?: string; reason_code: string; reason_detail: string;
    ai_recommendation?: string; department_id?: string;
  }>;
}

async function main() {
  const seedPath = path.join(__dirname, 'seed_data.json');
  const raw = fs.readFileSync(seedPath, 'utf-8');
  const seed: SeedData = JSON.parse(raw);

  console.log('🌱 Seeding database...');

  // Clear existing data in reverse dependency order
  await prisma.activityLog.deleteMany();
  await prisma.riskFlag.deleteMany();
  await prisma.digest.deleteMany();
  await prisma.update.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.goalKeyResult.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.keyResult.deleteMany();
  await prisma.objective.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();

  // Departments (without head initially)
  for (const d of seed.departments) {
    await prisma.department.create({
      data: {
        id: d.id,
        slug: d.slug,
        name: d.name,
        description: d.description,
        colourHex: d.colour_hex,
      },
    });
  }
  console.log(`  ✓ ${seed.departments.length} departments`);

  // Users
  for (const u of seed.users) {
    await prisma.user.create({
      data: {
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        departmentId: u.department_id,
        avatarUrl: u.avatar_url ?? null,
      },
    });
  }
  console.log(`  ✓ ${seed.users.length} users`);

  // Create admin user
  await prisma.user.upsert({
    where: { email: 'admin@lightwork.co' },
    update: { passwordHash: hashPassword('123456') },
    create: {
      email: 'admin@lightwork.co',
      name: 'Admin',
      role: 'admin',
      passwordHash: hashPassword('123456'),
      departmentId: seed.departments[0]?.id || null,
    },
  });
  console.log('  ✓ admin user (admin@lightwork.co / 123456)');

  // Patch department heads
  for (const d of seed.departments) {
    if (d.head_user_id) {
      await prisma.department.update({
        where: { id: d.id },
        data: { headUserId: d.head_user_id },
      });
    }
  }
  console.log('  ✓ department heads linked');

  // Objectives
  for (const o of seed.objectives) {
    await prisma.objective.create({
      data: {
        id: o.id,
        title: o.title,
        description: o.description,
        quarter: o.quarter,
        ownerId: o.owner_id,
        startDate: new Date(o.start_date),
        endDate: new Date(o.end_date),
        confidence: o.confidence ?? 'on_track',
      },
    });
  }
  console.log(`  ✓ ${seed.objectives.length} objectives`);

  // Key Results
  for (const k of seed.key_results) {
    // Compute progress for metric-based KRs
    let progressPct = 0;
    if ((k.rollup_mode ?? 'metric') === 'metric') {
      const range = k.target_value - k.start_value;
      if (range > 0) {
        progressPct = Math.max(0, Math.min(100,
          ((k.current_value - k.start_value) / range) * 100
        ));
      }
    }

    await prisma.keyResult.create({
      data: {
        id: k.id,
        objectiveId: k.objective_id,
        title: k.title,
        description: k.description,
        metricType: k.metric_type,
        unit: k.unit,
        startValue: k.start_value,
        targetValue: k.target_value,
        currentValue: k.current_value,
        weight: k.weight ?? 1,
        ownerId: k.owner_id,
        rollupMode: k.rollup_mode ?? 'metric',
        confidence: k.confidence ?? 'on_track',
        progressPct: Math.round(progressPct * 100) / 100,
      },
    });
  }
  console.log(`  ✓ ${seed.key_results.length} key results`);

  // Goals
  for (const g of seed.goals) {
    await prisma.goal.create({
      data: {
        id: g.id,
        title: g.title,
        description: g.description,
        departmentId: g.department_id,
        ownerId: g.owner_id,
        startDate: new Date(g.start_date),
        endDate: new Date(g.end_date),
        confidence: g.confidence ?? 'on_track',
      },
    });
  }
  console.log(`  ✓ ${seed.goals.length} goals`);

  // Goal-KR links
  for (const link of seed.goal_key_results) {
    await prisma.goalKeyResult.create({
      data: {
        goalId: link.goal_id,
        keyResultId: link.key_result_id,
        weight: link.weight ?? 1,
      },
    });
  }
  console.log(`  ✓ ${seed.goal_key_results.length} goal-KR links`);

  // Projects
  for (const p of seed.projects) {
    await prisma.project.create({
      data: {
        id: p.id,
        goalId: p.goal_id,
        title: p.title,
        description: p.description,
        ownerId: p.owner_id,
        startDate: new Date(p.start_date),
        endDate: new Date(p.end_date),
        confidence: p.confidence ?? 'on_track',
      },
    });
  }
  console.log(`  ✓ ${seed.projects.length} projects`);

  // Tasks
  for (const t of seed.tasks) {
    await prisma.task.create({
      data: {
        id: t.id,
        projectId: t.project_id,
        title: t.title,
        description: t.description ?? null,
        ownerId: t.owner_id,
        status: t.status ?? 'todo',
        priority: t.priority ?? 'medium',
        weight: t.weight ?? 1,
        dueDate: t.due_date ? new Date(t.due_date) : null,
        completedAt: t.completed_at ? new Date(t.completed_at) : null,
        blockedReason: t.blocked_reason ?? null,
        lastUpdatedAt: t.completed_at ? new Date(t.completed_at) : null,
      },
    });
  }
  console.log(`  ✓ ${seed.tasks.length} tasks`);

  // Updates
  for (const u of (seed.updates ?? [])) {
    await prisma.update.create({
      data: {
        id: u.id,
        authorId: u.author_id,
        objectiveId: u.objective_id ?? null,
        keyResultId: u.key_result_id ?? null,
        goalId: u.goal_id ?? null,
        projectId: u.project_id ?? null,
        taskId: u.task_id ?? null,
        confidence: u.confidence ?? null,
        body: u.body,
        createdAt: new Date(u.created_at),
      },
    });
  }
  console.log(`  ✓ ${(seed.updates ?? []).length} updates`);

  // Risk flags
  for (const r of (seed.risk_flags ?? [])) {
    await prisma.riskFlag.create({
      data: {
        id: r.id,
        entityType: r.entity_type,
        entityId: r.entity_id,
        severity: r.severity,
        status: r.status ?? 'open',
        reasonCode: r.reason_code,
        reasonDetail: r.reason_detail,
        aiRecommendation: r.ai_recommendation ?? null,
        departmentId: r.department_id ?? null,
      },
    });
  }
  console.log(`  ✓ ${(seed.risk_flags ?? []).length} risk flags`);

  // Recompute all progress
  console.log('  ⏳ Recomputing progress...');

  // Compute project progress
  const projects = await prisma.project.findMany({
    include: { tasks: { where: { archivedAt: null } } },
  });
  for (const project of projects) {
    const totalWeight = project.tasks.reduce((s, t) => s + t.weight, 0);
    const weightedDone = project.tasks
      .filter((t) => t.status === 'done')
      .reduce((s, t) => s + t.weight, 0);
    const progress = totalWeight > 0 ? (weightedDone / totalWeight) * 100 : 0;
    await prisma.project.update({
      where: { id: project.id },
      data: { progressPct: Math.round(progress * 100) / 100 },
    });
  }

  // Compute goal progress
  const goals = await prisma.goal.findMany({
    include: { projects: { where: { archivedAt: null } } },
  });
  for (const goal of goals) {
    const avg = goal.projects.length > 0
      ? goal.projects.reduce((s, p) => s + p.progressPct, 0) / goal.projects.length
      : 0;
    await prisma.goal.update({
      where: { id: goal.id },
      data: { progressPct: Math.round(avg * 100) / 100 },
    });
  }

  // Compute objective progress (from KR progress)
  const objectives = await prisma.objective.findMany({
    include: { keyResults: { where: { archivedAt: null } } },
  });
  for (const obj of objectives) {
    const totalWeight = obj.keyResults.reduce((s, kr) => s + kr.weight, 0);
    const weighted = obj.keyResults.reduce((s, kr) => s + kr.weight * kr.progressPct, 0);
    const progress = totalWeight > 0 ? weighted / totalWeight : 0;
    await prisma.objective.update({
      where: { id: obj.id },
      data: { progressPct: Math.round(progress * 100) / 100 },
    });
  }

  console.log('  ✓ Progress recomputed');
  console.log('✅ Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
