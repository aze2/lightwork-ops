'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/context/user-context';
import {
  LayoutDashboard,
  Target,
  Building2,
  CheckSquare,
  FileText,
  ChevronDown,
  Zap,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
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
  };
  return labels[role] || role;
}

export function TopNav() {
  const pathname = usePathname();
  const { currentUser, users, setCurrentUser } = useUser();

  return (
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

        {/* User selector */}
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
            className="w-64 bg-gray-900 border-white/10"
          >
            <DropdownMenuLabel className="text-gray-400 text-xs">
              Switch User (Prototype)
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/10" />
            {users.map((user) => (
              <DropdownMenuItem
                key={user.id}
                onClick={() => setCurrentUser(user)}
                className={`cursor-pointer ${
                  user.id === currentUser?.id
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'text-gray-200 hover:text-white'
                }`}
              >
                <Avatar className="h-7 w-7 mr-2 border border-white/10">
                  <AvatarFallback className="bg-gray-800 text-[10px] text-gray-300">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm">{user.name}</span>
                  <span className="text-[10px] text-gray-500">
                    {getRoleBadge(user.role)} · {user.department?.name || 'N/A'}
                  </span>
                </div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
