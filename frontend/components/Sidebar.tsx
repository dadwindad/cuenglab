'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Package, ArrowDownToLine, ArrowUpFromLine,
  Users, FolderKanban, History, LogOut, Menu, Microscope
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useState } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function Sidebar({ user }: { user: any }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { t, language, setLanguage } = useLanguage();

  const handleLogout = async () => {
    await fetch('/cuenglab/api/auth/logout', { method: 'POST' });
    toast.success(t('common.success'));
    router.push('/login');
    router.refresh();
  };

  const navItems = [
    { name: t('nav.dashboard'), href: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'MEMBER'] },
    { name: t('nav.receive'), href: '/dashboard/receive', icon: ArrowDownToLine, roles: ['ADMIN', 'MEMBER'] },
    { name: t('nav.withdraw'), href: '/dashboard/withdraw', icon: ArrowUpFromLine, roles: ['ADMIN', 'MEMBER'] },
    { name: t('nav.materials'), href: '/dashboard/materials', icon: Package, roles: ['ADMIN'] },
    { name: t('nav.projects'), href: '/dashboard/projects', icon: FolderKanban, roles: ['ADMIN'] },
    { name: t('nav.users'), href: '/dashboard/users', icon: Users, roles: ['ADMIN'] },
    { name: t('nav.logs'), href: '/dashboard/logs', icon: History, roles: ['ADMIN'] },
  ];

  const filteredNav = navItems.filter(item => item.roles.includes(user.role));
  const currentPage = filteredNav.find(item => item.href === pathname)?.name || 'Lab Inventory';
  const initials = user.name
    ? user.name.trim().split(/\s+/).map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Microscope className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white leading-tight">Lab Inventory</h2>
            <p className="text-[10px] text-slate-400 leading-tight">ระบบวัสดุห้องปฏิบัติการ</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {filteredNav.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all active:scale-95",
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer: language + user */}
      <div className="p-3 border-t border-white/10 space-y-2.5">
        <div className="flex bg-white/10 rounded-lg p-0.5">
          <button
            onClick={() => setLanguage('th')}
            className={cn("flex-1 py-1.5 text-xs font-bold rounded-md transition-all",
              language === 'th' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-white")}
          >TH</button>
          <button
            onClick={() => setLanguage('en')}
            className={cn("flex-1 py-1.5 text-xs font-bold rounded-md transition-all",
              language === 'en' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-white")}
          >EN</button>
        </div>
        <div className="flex items-center gap-3 px-1">
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">{initials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">{user.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-slate-400 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-white/10"
            title={t('common.logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden md:flex w-64 h-full flex-col flex-shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b shadow-sm flex items-center px-4 z-50 gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={
            <Button variant="ghost" size="icon" className="-ml-2 flex-shrink-0">
              <Menu className="h-5 w-5" />
            </Button>
          } />
          <SheetContent side="left" className="p-0 w-72 border-0 bg-slate-900">
            <SidebarContent />
          </SheetContent>
        </Sheet>
        <span className="text-base font-semibold text-slate-800 flex-1 truncate">{currentPage}</span>
        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-bold text-indigo-700">{initials}</span>
        </div>
      </div>
    </>
  );
}
