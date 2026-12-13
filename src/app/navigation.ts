import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  CheckSquare,
  ListTodo,
  FileText,
  LayoutDashboard,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

interface NavDestination {
  path: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_DESTINATIONS: NavDestination[] = [
  { path: '/', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { path: '/health', label: 'Physical Health', shortLabel: 'Health', icon: Activity },
  { path: '/mind', label: 'Mental Health', shortLabel: 'Mind', icon: Brain },
  { path: '/learn', label: 'Knowledge & Learning', shortLabel: 'Learn', icon: BookOpen },
  { path: '/money', label: 'Finance', shortLabel: 'Money', icon: Wallet },
  { path: '/discipline', label: 'Discipline', shortLabel: 'Discipline', icon: CheckSquare },
  { path: '/tasks', label: 'Task Tracker', shortLabel: 'Tasks', icon: ListTodo },
  { path: '/docs', label: 'Docs', shortLabel: 'Docs', icon: FileText },
  { path: '/reports', label: 'Reports', shortLabel: 'Reports', icon: BarChart3 },
  { path: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export const MOBILE_PRIMARY_PATHS = ['/', '/health', '/mind', '/money'];
