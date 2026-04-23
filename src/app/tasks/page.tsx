'use client';

import { useEffect, useState, useCallback } from 'react';
import { useUser } from '@/context/user-context';
import { CheckCircle2, Clock, Shield, Plus, CheckSquare } from 'lucide-react';
import { toast } from 'sonner';

interface TaskData {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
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

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    urgent: 'bg-red-500/20 text-red-400 border-red-500/30',
    high: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    medium: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    low: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };
  return (
    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${colors[priority] || colors.medium}`}>
      {priority}
    </span>
  );
}

const nextStatus: Record<string, string> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
};

export default function TasksPage() {
  const { currentUser } = useUser();
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [allTasks, setAllTasks] = useState<TaskData[]>([]);
  const [filter, setFilter] = useState<'mine' | 'all'>('mine');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch('/api/tasks');
      const data: TaskData[] = await res.json();
      setAllTasks(data);
    } catch {
      console.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    let filtered = allTasks;
    if (filter === 'mine' && currentUser) {
      filtered = filtered.filter((t) => t.owner.id === currentUser.id);
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter((t) => t.status === statusFilter);
    }
    setTasks(filtered);
  }, [allTasks, filter, currentUser, statusFilter]);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Task marked as ${newStatus.replace('_', ' ')}`);
      fetchTasks();
    } catch {
      toast.error('Failed to update task');
    }
  };

  const isOverdue = (dueDate: string | null, status: string) => {
    if (!dueDate || status === 'done') return false;
    return new Date(dueDate) < new Date();
  };

  const isDueSoon = (dueDate: string | null, status: string) => {
    if (!dueDate || status === 'done') return false;
    const due = new Date(dueDate);
    const now = new Date();
    const diff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 3;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {filter === 'mine' ? 'My Tasks' : 'All Tasks'}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''} · {tasks.filter((t) => t.status === 'done').length} completed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-white/5 rounded-lg p-0.5">
            <button
              onClick={() => setFilter('mine')}
              className={`text-xs px-3 py-1.5 rounded-md transition-all ${
                filter === 'mine' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              My Tasks
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`text-xs px-3 py-1.5 rounded-md transition-all ${
                filter === 'all' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              All Tasks
            </button>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-gray-300"
          >
            <option value="all">All Status</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <CheckSquare className="h-10 w-10 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">
              {filter === 'mine'
                ? 'No tasks assigned to you'
                : 'No tasks found with this filter'}
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className={`glass-card p-4 flex items-center gap-4 ${
                isOverdue(task.dueDate, task.status) ? 'border-red-500/30' : ''
              }`}
            >
              <button
                onClick={() =>
                  handleStatusChange(task.id, nextStatus[task.status] || 'todo')
                }
                className="flex-shrink-0 transition-transform hover:scale-110"
                title={`Click to ${task.status === 'done' ? 'reopen' : 'advance status'}`}
              >
                {task.status === 'done' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : task.status === 'blocked' ? (
                  <Shield className="h-5 w-5 text-red-500" />
                ) : task.status === 'in_progress' ? (
                  <Clock className="h-5 w-5 text-blue-400" />
                ) : (
                  <div className="h-5 w-5 rounded-full border-2 border-gray-600 hover:border-violet-500 transition-colors" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${task.status === 'done' ? 'text-gray-500 line-through' : 'text-white'}`}>
                  {task.title}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: task.project.goal.department.colourHex + '20',
                      color: task.project.goal.department.colourHex,
                    }}
                  >
                    {task.project.goal.department.name}
                  </span>
                  <span className="text-[10px] text-gray-500">
                    {task.project.title}
                  </span>
                  {filter === 'all' && (
                    <span className="text-[10px] text-gray-600">
                      · {task.owner.name}
                    </span>
                  )}
                </div>
                {task.blockedReason && (
                  <p className="text-[10px] text-red-400 mt-1">
                    🚫 {task.blockedReason}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <PriorityBadge priority={task.priority} />
                {task.dueDate && (
                  <span
                    className={`text-[10px] ${
                      isOverdue(task.dueDate, task.status)
                        ? 'text-red-400 font-semibold'
                        : isDueSoon(task.dueDate, task.status)
                        ? 'text-amber-400'
                        : 'text-gray-500'
                    }`}
                  >
                    {new Date(task.dueDate).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                )}
                <StatusChip status={task.status} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
