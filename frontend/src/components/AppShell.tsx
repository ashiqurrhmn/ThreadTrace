'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Award, Building2, ChevronDown, ExternalLink, FileSpreadsheet, GitBranch, Layers, LayoutDashboard, Menu, Moon, QrCode, Settings, ShieldCheck, Sun, X } from 'lucide-react';
import { API_BASE } from '@/lib/api';
import { PersonaKey, useAuth } from '@/lib/auth-context';

const groups = [
  { label: 'WORKSPACE', items: [
    { href: '/', label: 'Overview', icon: LayoutDashboard },
    { href: '/parties', label: 'Parties & facilities', icon: Building2 },
    { href: '/lots', label: 'Lots & events', icon: Layers },
    { href: '/trace', label: 'Traceability', icon: GitBranch },
  ] },
  { label: 'ASSURANCE', items: [
    { href: '/evidence', label: 'Certificates', icon: Award },
    { href: '/passports', label: 'Product passports', icon: QrCode },
    { href: '/compliance', label: 'Compliance', icon: ShieldCheck },
  ] },
  { label: 'MANAGE', items: [
    { href: '/imports', label: 'Imports', icon: FileSpreadsheet },
    { href: '/settings', label: 'Settings', icon: Settings },
  ] },
];
const personas: Array<{ key: PersonaKey; label: string }> = [
  { key: 'AUDITOR', label: 'EU Auditor' }, { key: 'FACTORY_ADMIN', label: 'Factory Admin' },
  { key: 'BRAND_NW', label: 'NordicWear' }, { key: 'BRAND_ES', label: 'EuroStyle' },
  { key: 'PUBLIC', label: 'Public Consumer' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { persona, user, switchPersona, loading } = useAuth();
  const [status, setStatus] = useState<'checking' | 'online' | 'database-offline' | 'api-offline'>('checking');
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const standalone = pathname.startsWith('/passport/');
  const current = groups.flatMap((group) => group.items).find((item) => item.href === pathname);

  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tt_theme');
      if (saved === 'light' || saved === 'dark') setTheme(saved);
    } catch { /* Keep the default if browser storage is unavailable. */ }
  }, []);
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem('tt_theme', next); } catch { /* Theme still works for this session. */ }
  };
  useEffect(() => {
    if (standalone) return;
    let active = true;
    const check = async () => {
      try {
        const response = await fetch(`${API_BASE}/health`, { cache: 'no-store' });
        const data = await response.json();
        if (active) setStatus(data?.database?.reachable ? 'online' : 'database-offline');
      } catch { if (active) setStatus('api-offline'); }
    };
    check();
    const timer = setInterval(check, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [standalone]);
  if (standalone) return <>{children}</>;

  return (
    <div className={`workspace min-h-screen bg-[#f4efe9] ${theme === 'dark' ? 'theme-dark' : ''}`}>
      {menuOpen && <button className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`fixed bottom-3 left-3 top-3 z-50 flex w-[260px] flex-col overflow-hidden rounded-2xl bg-[#181818] text-white shadow-lg transition-transform duration-200 lg:bottom-5 lg:left-5 lg:top-5 lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-[110%]'}`}>
        <div className="flex items-center justify-between px-6 pb-5 pt-6">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/threadtrace-logo.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" priority />
            <span className="text-[17px] font-bold tracking-tight">ThreadTrace</span>
          </Link>
          <button onClick={() => setMenuOpen(false)} className="rounded-lg p-1 text-slate-300 lg:hidden" aria-label="Close navigation"><X size={20} /></button>
        </div>
        <div className="flex items-center gap-3 px-6 pb-7 pt-1">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2c2c2c] text-sm font-semibold text-white">{user.name.trim().charAt(0).toUpperCase() || 'T'}</span>
          <div className="min-w-0"><div className="truncate text-xs font-semibold text-white" title={user.name}>{user.name}</div><div className="mt-1 truncate text-[11px] text-slate-400">{personas.find((p) => p.key === persona)?.label ?? 'Workspace'}</div></div>
        </div>
        <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          <div className="px-3 pb-3 text-[10px] font-semibold tracking-[.18em] text-slate-500">NAVIGATION</div>
          <div className="space-y-1">{groups.flatMap((group) => group.items).map((item) => {
              const Icon = item.icon; const active = pathname === item.href;
              return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${active ? 'bg-[#303030] text-white' : 'text-slate-400 hover:bg-white/10 hover:text-white'}`}><Icon size={17} strokeWidth={1.7} /><span>{item.label}</span></Link>;
            })}</div>
        </nav>
        <div className="mx-5 mb-5 border-t border-white/10 pt-3">
          <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-slate-400 transition hover:bg-white/10 hover:text-white">{theme === 'dark' ? <Sun size={17} strokeWidth={1.7} /> : <Moon size={17} strokeWidth={1.7} />}<span>Theme</span><span className="ml-auto text-[11px] text-slate-500">{theme === 'dark' ? 'Dark' : 'Light'}</span></button>
          <Link href="/passport/DPP-2026-NW-001" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"><ExternalLink size={17} strokeWidth={1.7} /><span>Sample passport</span></Link>
        </div>
      </aside>
      <div className="min-w-0 lg:pl-[300px]">
        <header className="workspace-header sticky top-0 z-30 border-b border-[#e5ded7] bg-[#f4efe9]/95 backdrop-blur">
          <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7 lg:px-9">
            <div className="flex items-center gap-3">
              <button onClick={() => setMenuOpen(true)} className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden" aria-label="Open navigation" aria-expanded={menuOpen}><Menu size={19} /></button>
              <div><div className="text-[11px] font-semibold uppercase tracking-[.13em] text-slate-400">ThreadTrace / Workspace</div><div className="mt-0.5 text-sm font-semibold text-slate-800">{current?.label ?? 'Workspace'}</div></div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${status === 'online' ? 'bg-emerald-50 text-emerald-800' : status !== 'checking' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'}`}><span className={`h-2 w-2 rounded-full ${status === 'online' ? 'bg-emerald-500' : status !== 'checking' ? 'bg-amber-500' : 'bg-slate-400'}`} />{status === 'online' ? 'System online' : status === 'database-offline' ? 'Database offline' : status === 'api-offline' ? 'API unavailable' : 'Checking status'}</span>
              <label className="relative flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500"><span className="hidden sm:inline">View as</span><select aria-label="Switch audience" disabled={loading} value={persona} onChange={(event) => switchPersona(event.target.value as PersonaKey)} className="max-w-[140px] appearance-none bg-transparent pr-4 font-semibold text-slate-800 outline-none disabled:opacity-50">{personas.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-2 text-slate-400" /></label>
              <span className="hidden max-w-40 truncate text-xs text-slate-500 xl:block">{user.name}</span>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-7 lg:px-9 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
