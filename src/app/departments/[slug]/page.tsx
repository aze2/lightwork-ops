'use client';

import { useEffect, useState, useCallback, use } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Flame, Shield, Plus } from 'lucide-react';
import Link from 'next/link';
import { useUser } from '@/context/user-context';
import { toast } from 'sonner';

interface TaskData {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  weight: number;
  blockedReason: string | null;
  owner: { id: string; name: string };
  project: {
    id: string;
    title: string;
    goal: {
      id: string;
      title: string;
      department: { id: string; name: string; slug: string; colourHex: string };
    };
  };
}

interface ProjectData {
  id: string;
  title: string;
  progressPct: number;
  confidence: string;
  startDate: string;
  endDate: string;
  owner: { id: string; name: string };
  goal: { id: string; title: string; department: { id: string; name: string; slug: string } };
  tasks: { id: string; status: string }[];
}

interface GoalData {
  id: string;
  title: string;
  description: string | null;
  progressPct: number;
  confidence: string;
  department: { id: string; name: string; slug: string; colourHex: string };
  owner: { id: string; name: string };
  projects: {
    id: string;
    title: string;
    progressPct: number;
    confidence: string;
    owner: { id: string; name: string };
    _count: { tasks: number };
  }[];
}

function ConfidenceDot({ confidence }: { confidence: string }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full confidence-${confidence.replace('_', '-')}`}
      title={confidence.replace('_', ' ')}
    />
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

function PriorityDot({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    urgent: 'bg-red-500',
    high: 'bg-amber-500',
    medium: 'bg-blue-500',
    low: 'bg-gray-500',
  };
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${colors[priority] || colors.medium}`}
      title={priority}
    />
  );
}

const statusOrder = ['todo', 'in_progress', 'done', 'blocked'];
const nextStatus: Record<string, string> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
};

export default function DepartmentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { currentUser } = useUser();
  const [goals, setGoals] = useState<GoalData[]>([]);
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', projectId: '', priority: 'medium', dueDate: '' });

  const fetchData = useCallback(async () => {
    try {
      const [goalsRes, tasksRes, projRes] = await Promise.all([
        fetch(`/api/goals?departmentSlug=${slug}`),
        fetch('/api/tasks'),
        fetch('/api/projects'),
      ]);
      const allGoals: GoalData[] = await goalsRes.json();
      const allTasks: TaskData[] = await tasksRes.json();
      const allProjects: ProjectData[] = await projRes.json();

      const deptGoals = allGoals.filter((g) => g.department.slug === slug);
      const goalIds = new Set(deptGoals.map((g) => g.id));
      const deptProjects = allProjects.filter((p) => goalIds.has(p.goal.id));
      const projectIds = new Set(deptProjects.map((p) => p.id));
      const deptTasks = allTasks.filter((t) => projectIds.has(t.project.id));

      setGoals(deptGoals);
      setTasks(deptTasks);
      setProjects(deptProjects);
    } catch (err) {
      console.error('Failed to load:', err);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Task marked as ${newStatus.replace('_', ' ')}`);
      fetchData();
    } catch {
      toast.error('Failed to update task');
    }
  };

  const handleConfidenceChange = async (goalId: string, confidence: string) => {
    try {
      await fetch('/api/goals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: goalId, confidence }),
      });
      toast.success(`Goal confidence updated to ${confidence.replace('_', ' ')}`);
      fetchData();
    } catch {
      toast.error('Failed to update confidence');
    }
  };

  const handleCreateTask = async () => {
    if (!newTask.title || !newTask.projectId || !currentUser) return;
    try {
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTask,
          ownerId: currentUser.id,
          dueDate: newTask.dueDate || null,
        }),
      });
      toast.success('Task created');
      setShowNewTask(false);
      setNewTask({ title: '', projectId: '', priority: 'medium', dueDate: '' });
      fetchData();
    } catch {
      toast.error('Failed to create task');
    }
  };

  const deptName = goals[0]?.department?.name || slug.charAt(0).toUpperCase() + slug.slice(1);
  const deptColor = goals[0]?.department?.colourHex || '#7C3AED';

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-64 rounded-lg" />
        <div className="skeleton h-32 rounded-xl" />
        <div className="skeleton h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="h-4 w-4 rounded-full" style={{ backgroundColor: deptColor }} />
          <h1 className="text-2xl font-bold text-white">{deptName}</h1>
        </div>
      </div>

      {/* Goals */}
      {goals.map((goal) => (
        <div key={goal.id} className="glass-card p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-white">{goal.title}</h3>
              {goal.description && (
                <p className="text-sm text-gray-400 mt-1">{goal.description}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">Owner: {goal.owner.name}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-mono text-gray-400">{Math.round(goal.progressPct)}%</span>
              <select
                value={goal.confidence}
                onChange={(e) => handleConfidenceChange(goal.id, e.target.value)}
                className="text-xs bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-gray-300"
              >
                <option value="on_track">🟢 On Track</option>
                <option value="at_risk">🟡 At Risk</option>
                <option value="off_track">🔴 Off Track</option>
              </select>
            </div>
          </div>
          <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full rounded-full progress-fill"
              style={{ width: `${goal.progressPct}%`, backgroundColor: deptColor }}
            />
          </div>
        </div>
      ))}

      {/* Projects */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Projects</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 stagger-children">
          {projects.map((proj) => {
            const done = proj.tasks.filter((t) => t.status === 'done').length;
            const total = proj.tasks.length;
            return (
              <div key={proj.id} className="glass-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-white text-sm">{proj.title}</h4>
                  <ConfidenceDot confidence={proj.confidence} />
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full progress-fill"
                    style={{ width: `${proj.progressPct}%`, backgroundColor: deptColor }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{Math.round(proj.progressPct)}% · {done}/{total} tasks</span>
                  <span>{proj.owner.name}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tasks */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Tasks</h2>
          <button
            onClick={() => setShowNewTask(!showNewTask)}
            className="flex items-center gap-1.5 text-sm bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Task
          </button>
        </div>

        {showNewTask && (
          <div className="glass-card p-4 space-y-3 animate-fade-in">
            <input
              type="text"
              placeholder="Task title..."
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={newTask.projectId}
                onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })}
                className="bg-white/5 border border-white/10 rounded-lg px-2 py-2 text-sm text-gray-300"
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <select
                value={newTask.priority}
                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                className="bg-white/5 border border-white/10 rounded-lg px-2 py-2 text-sm text-gray-300"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <input
                type="date"
                value={newTask.dueDate}
                onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                className="bg-white/5 border border-white/10 rounded-lg px-2 py-2 text-sm text-gray-300"
              />
            </div>
            <button
              onClick={handleCreateTask}
              disabled={!newTask.title || !newTask.projectId}
              className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm px-4 py-2 rounded-lg transition-colors"
            >
              Create Task
            </button>
          </div>
        )}

        <div className="space-y-2">
          {tasks.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-gray-600 mx-auto mb-3" />
              <p className="text-sm text-gray-400">No tasks in this department</p>
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="glass-card p-4 flex items-center gap-4">
                <button
                  onClick={() =>
                    handleStatusChange(task.id, nextStatus[task.status] || 'todo')
                  }
                  className="flex-shrink-0"
                  title={`Click to ${task.status === 'done' ? 'reopen' : 'advance status'}`}
                >
                  {task.status === 'done' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : task.status === 'blocked' ? (
                    <Shield className="h-5 w-5 text-red-500" />
                  ) : task.status === 'in_progress' ? (
                    <Clock className="h-5 w-5 text-blue-400" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-gray-600" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${task.status === 'done' ? 'text-gray-500 line-through' : 'text-white'}`}>
                    {task.title}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {task.project.title} · {task.owner.name}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <PriorityDot priority={task.priority} />
                  {task.dueDate && (
                    <span className="text-[10px] text-gray-500">
                      {new Date(task.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                  <StatusChip status={task.status} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
