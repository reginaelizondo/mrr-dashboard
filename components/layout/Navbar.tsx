'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Archive, ChevronDown, BarChart3, LogOut, LayoutDashboard, PieChart, UserMinus, RotateCcw, MessageSquare, MessageSquareWarning, Smile, Boxes, Gauge } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { navItems as navConfig } from '@/lib/nav-config';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, PieChart, UserMinus, RotateCcw, MessageSquare, MessageSquareWarning, Smile, Boxes, Gauge, BarChart3,
};

const allItems = navConfig.map(item => ({ ...item, icon: ICONS[item.iconName] }));
// Vistas archivadas: fuera de la barra (siguen disponibles en el menú "Archivadas" y por URL).
const navItems = allItems.filter(item => !item.archived);
const archivedItems = allItems.filter(item => item.archived);

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' });
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="bg-gradient-to-r from-[#0E3687] to-[#0A2A6B] shadow-lg">
      <div className="flex h-16 items-center px-6 max-w-[1400px] mx-auto">
        {/* Logo */}
        <div className="flex items-center gap-3 mr-6 shrink-0 whitespace-nowrap">
          <div className="h-9 w-9 rounded-lg bg-white/15 flex items-center justify-center">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-semibold text-white text-sm tracking-wide">MRR Dashboard</span>
            <span className="block text-[10px] text-white/50 -mt-0.5">Revenue Analytics</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-0.5 min-w-0 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 text-sm whitespace-nowrap rounded-lg transition-all duration-200',
                  pathname === item.href
                    ? 'bg-white/15 text-white font-medium shadow-sm'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {archivedItems.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 text-sm whitespace-nowrap rounded-lg transition-all duration-200 ml-1',
                  archivedItems.some((i) => i.href === pathname) ? 'bg-white/15 text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/10'
                )}
              >
                <Archive className="h-4 w-4" />
                Archivadas
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Vistas archivadas</DropdownMenuLabel>
              {archivedItems.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link href={item.href} prefetch={false} className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-white/60 hover:text-white hover:bg-white/10"
          >
            <LogOut className="h-4 w-4 mr-1.5" />
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
