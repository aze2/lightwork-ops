'use client';

import { useEffect, useState } from 'react';
import { ChevronRight, ChevronDown, Target, Layers, FolderOpen, CheckSquare } from 'lucide-react';

interface TaskData {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  owner: { id: string; name: string };
}

interface ProjectData {
  id: string;
  title: string;
  progressPct: number;
  confidence: string;
  owner: { id: string; name: string };
  tasks: TaskData[];
}

interface GoalData {
  id: string;
  title: string;
  progressPct: number;
  confidence: string;
  department: { id: string; name: string; slug: string; colourHex: string };
  owner: { id: string; name: string };
  projects: ProjectData[];
}

interface KRData {
  id: string;
  title: string;
  progressPct: number;
  confidence: string;
  metricType: string;
  currentValue: number;
  targetValue: number;
  unit: string | null;
  owner: { id: string; name: string };
  goalLinks: { goal: GoalData; weight: number }[];
}

interface ObjectiveData {
  id: string;
  title: string;
  progressPct: number;
  confidence: string;
  quarter: string;
  owner: { id: string; name: string };
  keyResults: KRData[];
}

function ConfidenceDot({ confidence }: { confidence: string }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full confidence-${confidence.replace('_', '-')}`}
      title={confidence.replace('_', ' ')}
    />
  );
}

function ProgressBar({ value, color = '#7C3AED' }: { value: number; color?: string }) {
  return (
    <div className="w-24 h-1.5 rounded-full bg-white/5 overflow-hidden flex-shrink-0">
      <div
        className="h-full rounded-full progress-fill"
        style={{ width: `${Math.min(100, value)}%`, backgroundColor: color }}
      />
    </div>
  );
}

function StatusChip({ status }: { status: string }) {
  const styles: Record<string, string> = {
    done: 'bg-emerald-500/20 text-emerald-400',
    in_progress: 'bg-blue-500/20 text-blue-400',
    todo: 'bg-gray-500/20 text-gray-400',
    blocked: 'bg-red-500/20 text-red-400',
  };
  return (
    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.todo}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

function TreeNode({
  level,
  icon,
  title,
  subtitle,
  progress,
  confidence,
  color,
  children,
  defaultOpen = false,
}: {
  level: number;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  progress: number;
  confidence: string;
  color?: string;
  children?: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const hasChildren = !!children;

  return (
    <div className={`${level > 0 ? 'ml-6 border-l border-white/5 pl-4' : ''}`}>
      <button
        onClick={() => hasChildren && setOpen(!open)}
        className={`w-full flex items-center gap-3 py-2.5 px-3 rounded-lg text-left transition-all ${
          hasChildren ? 'hover:bg-white/5 cursor-pointer' : 'cursor-default'
        }`}
      >
        {hasChildren ? (
          open ? (
            <ChevronDown className="h-4 w-4 text-gray-500 flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-gray-500 flex-shrink-0" />
          )
        ) : (
          <span className="w-4 flex-shrink-0" />
        )}
        <span className="flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{title}</p>
          {subtitle && (
            <p className="text-[11px] text-gray-500 truncate">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="text-xs font-mono text-gray-400">{Math.round(progress)}%</span>
          <ProgressBar value={progress} color={color} />
          <ConfidenceDot confidence={confidence} />
        </div>
      </button>
      {open && children && (
        <div className="animate-fade-in">{children}</div>
      )}
    </div>
  );
}

export default function OKRsPage() {
  const [objectives, setObjectives] = useState<ObjectiveData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/objectives')
      .then((r) => r.json())
      .then((data) => {
        setObjectives(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-12 rounded-lg" style={{ marginLeft: `${i * 16}px` }} />
        ))}
      </div>
    );
  }

  // Deduplicate goals across KRs
  const getUniqueGoals = (krs: KRData[]) => {
    const seen = new Set<string>();
    const goals: (GoalData & { weight: number })[] = [];
    for (const kr of krs) {
      for (const link of kr.goalLinks) {
        if (!seen.has(link.goal.id)) {
          seen.add(link.goal.id);
          goals.push({ ...link.goal, weight: link.weight });
        }
      }
    }
    return goals;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">OKR Cascade</h1>
        <p className="text-sm text-gray-400 mt-1">
          Company Objective → Key Results → Department Goals → Projects → Tasks
        </p>
      </div>

      <div className="glass-card p-4">
        {objectives.length === 0 ? (
          <div className="text-center py-12">
            <Target className="h-10 w-10 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No objectives found</p>
          </div>
        ) : (
          objectives.map((obj) => (
            <TreeNode
              key={obj.id}
              level={0}
              icon={<Target className="h-5 w-5 text-violet-400" />}
              title={obj.title}
              subtitle={`${obj.quarter} · ${obj.owner.name}`}
              progress={obj.progressPct}
              confidence={obj.confidence}
              color="#7C3AED"
              defaultOpen={true}
            >
              {obj.keyResults.map((kr) => (
                <TreeNode
                  key={kr.id}
                  level={1}
                  icon={<Layers className="h-4 w-4 text-blue-400" />}
                  title={kr.title}
                  subtitle={`${kr.currentValue}/${kr.targetValue} ${kr.unit || ''} · ${kr.owner.name}`}
                  progress={kr.progressPct}
                  confidence={kr.confidence}
                  color="#2563EB"
                  defaultOpen={true}
                >
                  {/* Show goals linked to this KR */}
                  {kr.goalLinks.map((link) => (
                    <TreeNode
                      key={`${kr.id}-${link.goal.id}`}
                      level={2}
                      icon={
                        <div
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: link.goal.department.colourHex }}
                        />
                      }
                      title={link.goal.title}
                      subtitle={`${link.goal.department.name} · ${link.goal.owner.name}`}
                      progress={link.goal.progressPct}
                      confidence={link.goal.confidence}
                      color={link.goal.department.colourHex}
                    >
                      {link.goal.projects.map((proj) => (
                        <TreeNode
                          key={proj.id}
                          level={3}
                          icon={<FolderOpen className="h-4 w-4 text-sky-400" />}
                          title={proj.title}
                          subtitle={proj.owner.name}
                          progress={proj.progressPct}
                          confidence={proj.confidence}
                          color="#0EA5E9"
                        >
                          {proj.tasks.map((task) => (
                            <div
                              key={task.id}
                              className="ml-6 border-l border-white/5 pl-4"
                            >
                              <div className="flex items-center gap-3 py-2 px-3">
                                <span className="w-4 flex-shrink-0" />
                                <CheckSquare className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />
                                <p className="text-sm text-gray-300 flex-1 truncate">
                                  {task.title}
                                </p>
                                <span className="text-[10px] text-gray-500 flex-shrink-0">
                                  {task.owner.name}
                                </span>
                                <StatusChip status={task.status} />
                              </div>
                            </div>
                          ))}
                        </TreeNode>
                      ))}
                    </TreeNode>
                  ))}
                </TreeNode>
              ))}
            </TreeNode>
          ))
        )}
      </div>
    </div>
  );
}
