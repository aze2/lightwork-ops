'use client';

import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Target, TrendingUp, Activity, Flame, Shield } from 'lucide-react';
import Link from 'next/link';

interface DepartmentData {
  id: string;
  slug: string;
  name: string;
  colourHex: string;
  head: { id: string; name: string } | null;
  goalProgress: number;
  confidence: string;
  totalTasks: number;
  doneTasks: number;
  blockedTasks: number;
  overdueTasks: number;
}

interface RiskItem {
  entityType: string;
  entityId: string;
  entityTitle: string;
  severity: string;
  reasonCode: string;
  reasonDetail: string;
  departmentId: string | null;
  ownerName?: string;
  aiRecommendation?: string | null;
}

function ConfidenceDot({ confidence }: { confidence: string }) {
  return (
    <span
      className={`inline-block h-3 w-3 rounded-full confidence-${confidence.replace('_', '-')}`}
      title={confidence.replace('_', ' ')}
    />
  );
}

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
      <div
        className="h-full rounded-full progress-fill"
        style={{ width: `${Math.min(100, value)}%`, backgroundColor: color }}
      />
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    warning: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    info: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${colors[severity] || colors.info}`}>
      {severity.toUpperCase()}
    </span>
  );
}

export default function CommandCentre() {
  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [deptRes, riskRes] = await Promise.all([
        fetch('/api/departments'),
        fetch('/api/risks'),
      ]);
      const deptData = await deptRes.json();
      const riskData = await riskRes.json();
      setDepartments(deptData);
      setRisks(riskData);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalTasks = departments.reduce((s, d) => s + d.totalTasks, 0);
  const doneTasks = departments.reduce((s, d) => s + d.doneTasks, 0);
  const blockedTasks = departments.reduce((s, d) => s + d.blockedTasks, 0);
  const overdueTasks = departments.reduce((s, d) => s + d.overdueTasks, 0);
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton h-48 rounded-xl" />
            ))}
          </div>
          <div className="skeleton h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Command Centre</h1>
        <p className="text-sm text-gray-400 mt-1">
          Real-time operations overview across all departments
        </p>
      </div>

      {/* KPI Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/20">
            <CheckCircle2 className="h-5 w-5 text-violet-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{completionRate}%</p>
            <p className="text-xs text-gray-400">Completed</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/20">
            <Target className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{doneTasks}<span className="text-sm text-gray-500">/{totalTasks}</span></p>
            <p className="text-xs text-gray-400">Tasks Done</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20">
            <Clock className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{overdueTasks}</p>
            <p className="text-xs text-gray-400">Overdue</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/20">
            <AlertTriangle className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{risks.length}</p>
            <p className="text-xs text-gray-400">Active Risks</p>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Tiles */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Activity className="h-5 w-5 text-violet-400" />
            Department Status
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 stagger-children">
            {departments.map((dept) => (
              <Link
                key={dept.id}
                href={`/departments/${dept.slug}`}
                className="glass-card p-5 group cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: dept.colourHex }}
                    />
                    <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                      {dept.name}
                    </h3>
                  </div>
                  <ConfidenceDot confidence={dept.confidence} />
                </div>

                <ProgressBar value={dept.goalProgress} color={dept.colourHex} />

                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm font-medium text-white">
                    {dept.goalProgress}%
                  </span>
                  <span className="text-xs text-gray-500">
                    {dept.head?.name || 'No head assigned'}
                  </span>
                </div>

                <div className="flex gap-4 mt-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    {dept.doneTasks} done
                  </span>
                  {dept.blockedTasks > 0 && (
                    <span className="flex items-center gap-1 text-red-400">
                      <Shield className="h-3 w-3" />
                      {dept.blockedTasks} blocked
                    </span>
                  )}
                  {dept.overdueTasks > 0 && (
                    <span className="flex items-center gap-1 text-amber-400">
                      <Flame className="h-3 w-3" />
                      {dept.overdueTasks} overdue
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Risk Inbox */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            Risk Inbox
            {risks.length > 0 && (
              <span className="ml-auto text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full border border-red-500/30">
                {risks.length}
              </span>
            )}
          </h2>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {risks.length === 0 ? (
              <div className="glass-card p-8 text-center">
                <TrendingUp className="h-8 w-8 text-emerald-500 mx-auto mb-3" />
                <p className="text-sm text-gray-400">All clear — no active risks!</p>
              </div>
            ) : (
              risks.map((risk, i) => (
                <div
                  key={`${risk.entityId}-${risk.reasonCode}-${i}`}
                  className="glass-card p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-white leading-snug flex-1">
                      {risk.entityTitle}
                    </p>
                    <SeverityBadge severity={risk.severity} />
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {risk.reasonDetail}
                  </p>
                  {risk.ownerName && (
                    <p className="text-[10px] text-gray-500">
                      Owner: {risk.ownerName}
                    </p>
                  )}
                  {risk.aiRecommendation && (
                    <div className="bg-violet-500/10 border border-violet-500/20 rounded-lg px-3 py-2 mt-2">
                      <p className="text-xs text-violet-300">
                        💡 {risk.aiRecommendation}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
