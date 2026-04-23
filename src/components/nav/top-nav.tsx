'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/context/user-context';
import { useState } from 'react';
import {
  LayoutDashboard,
  Target,
  Building2,
  CheckSquare,
  FileText,
  ChevronDown,
  Zap,
  LogOut,
  Users,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const navItems = [
  { href: '/', label: 'Command Centre', icon: LayoutDashboard },
  { href: '/okrs', label: 'OKRs', icon: Target },
  { href: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { href: '/digest', label: 'Digest', icon: FileText },
];

const departments = [
  { slug: 'management', name: 'Management' },
  { slug: 'engineering', name: 'Engineering' },
  { slug: 'product', name: 'Product' },
  { slug: 'commercial', name: 'Commercial' },
  { slug: 'operations', name: 'Operations' },
];

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getRoleBadge(role: string) {
  const labels: Record<string, string> = {
    founder: 'Founder',
    associate: "Founder's Associate",
    dept_head: 'Dept Head',
    ic: 'Team Member',
    admin: 'Admin',
  };
  return labels[role] || role;
}

// Inline switch user dialog
function SwitchUserDialog({ onClose, onSwitch }: { onClose: () => void; onSwitch: (email: string, password: string) => Promise<boolean> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { users } = useUser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const ok = await onSwitch(email, password);
    if (!ok) {
      setError('Invalid email or password');
      setLoading(false);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-800/80 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
          <Users className="h-5 w-5 text-violet-400" />
          Switch User
        </h3>
        <p className="text-sm text-gray-400 mb-5">Sign in as a different team member</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@lightwork.co"
              required
              autoFocus
              className="w-full px-3 py-2.5 bg-gray-800/60 border border-gray-700/60 rounded-xl text-white placeholder:text-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-3 py-2.5 bg-gray-800/60 border border-gray-700/60 rounded-xl text-white placeholder:text-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 text-sm text-gray-400 hover:text-white border border-gray-700/60 rounded-xl transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 py-2.5 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-xl font-medium transition-colors disabled:opacity-50">
              {loading ? 'Signing in...' : 'Switch'}
            </button>
          </div>
        </form>

        {/* Quick list of team members */}
        {users.length > 0 && (
          <div className="mt-5 pt-4 border-t border-gray-800/60">
            <p className="text-xs text-gray-500 mb-2">Team members:</p>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setEmail(u.email)}
                  className="w-full text-left px-2 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors flex items-center justify-between"
                >
                  <span>{u.name}</span>
                  <span className="text-gray-600">{u.email}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TopNav() {
  const pathname = usePathname();
  const { currentUser, logout, switchUser } = useUser();
  const [showSwitchDialog, setShowSwitchDialog] = useState(false);

  // Don't render nav on login page
  if (pathname === '/login') return null;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-gray-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/25 transition-shadow group-hover:shadow-violet-500/40">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight hidden sm:inline">
              LightWork
            </span>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden md:inline">{item.label}</span>
                </Link>
              );
            })}

            {/* Departments dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  pathname.startsWith('/departments')
                    ? 'bg-white/10 text-white'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span className="hidden md:inline">Departments</span>
                <ChevronDown className="h-3 w-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-gray-900 border-white/10"
              >
                {departments.map((dept) => (
                  <DropdownMenuItem
                    key={dept.slug}
                    className="text-gray-200 hover:text-white cursor-pointer"
                    onClick={() => window.location.href = `/departments/${dept.slug}`}
                  >
                    {dept.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 transition-all">
              <Avatar className="h-8 w-8 border border-white/20">
                <AvatarFallback className="bg-gradient-to-br from-violet-600 to-indigo-600 text-xs text-white font-semibold">
                  {currentUser ? getInitials(currentUser.name) : '?'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden lg:flex flex-col items-start">
                <span className="text-white font-medium text-xs">
                  {currentUser?.name || 'Loading...'}
                </span>
                <span className="text-gray-500 text-[10px]">
                  {currentUser ? getRoleBadge(currentUser.role) : ''}
                </span>
              </div>
              <ChevronDown className="h-3 w-3 text-gray-400" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 bg-gray-900 border-white/10"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-gray-400 text-xs">
                  Signed in as
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              {currentUser && (
                <div className="px-2 pb-2">
                  <p className="text-sm font-medium text-white">{currentUser.name}</p>
                  <p className="text-xs text-gray-500">{currentUser.email}</p>
                </div>
              )}
              <DropdownMenuSeparator className="bg-white/10" />
              <DropdownMenuItem
                onClick={() => setShowSwitchDialog(true)}
                className="text-gray-200 hover:text-white cursor-pointer"
              >
                <Users className="h-4 w-4 mr-2" />
                Switch User
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-white/10" />
              <DropdownMenuItem
                onClick={logout}
                className="text-red-400 hover:text-red-300 cursor-pointer"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {showSwitchDialog && (
        <SwitchUserDialog
          onClose={() => setShowSwitchDialog(false)}
          onSwitch={switchUser}
        />
      )}
    </>
  );
}
