'use client';

import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Award, Building2, FileSpreadsheet, GitBranch, Layers, QrCode, Settings, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { KpiGridSkeleton } from '@/components/Skeleton';

interface OverviewResponse {
  offlineMode: boolean;
  counts?: { parties: number; lots: number; events: number; passports: number; activeCerts: number; expiringAlerts: number; importJobs: number };
  cache: { memoryEntries: number; diskEntries: number; cacheDir: string };
  cachedPassports: string[];
}
interface AlertItem { id: string; daysRemaining: number; message: string; evidence: { certificateNumber: string; certTypeCode: string; validUntil: string } }

export default function DashboardPage() {
  const { token, user } = useAuth();
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true); setError(false);
    apiFetch<OverviewResponse>('/audit/overview', { token }).then((data) => { if (active) setOverview(data); }).catch(() => { if (active) { setOverview(null); setError(true); } }).finally(() => { if (active) setLoading(false); });
    if (token) apiFetch<{ items: AlertItem[] }>('/evidences/alerts?unacknowledged=true', { token }).then((data) => { if (active) setAlerts(data.items); }).catch(() => { if (active) setAlerts([]); });
    else setAlerts([]);
    return () => { active = false; };
  }, [token]);

  const counts = overview?.counts;
  const metrics = [
    { label: 'Supply chain parties', value: counts?.parties, icon: Building2, href: '/parties', note: 'Suppliers & facilities' },
    { label: 'Tracked lots', value: counts?.lots, icon: Layers, href: '/lots', note: 'Across your supply chain' },
    { label: 'Production events', value: counts?.events, icon: GitBranch, href: '/trace', note: 'Recorded in the ledger' },
    { label: 'Product passports', value: counts?.passports, icon: QrCode, href: '/passports', note: 'In the passport registry' },
    { label: 'Active certificates', value: counts?.activeCerts, icon: Award, href: '/evidence', note: 'Supporting your claims' },
    { label: 'Cached snapshots', value: overview?.cache.diskEntries, icon: ShieldCheck, href: '/compliance', note: 'Available in local cache' },
  ];
  const modules = [
    { title: 'Explore traceability', desc: 'Follow materials through every stage of production.', href: '/trace', icon: GitBranch },
    { title: 'Manage certificates', desc: 'Review evidence and upcoming expiration dates.', href: '/evidence', icon: Award },
    { title: 'Product passports', desc: 'Create, publish and review product information.', href: '/passports', icon: QrCode },
    { title: 'Review compliance', desc: 'Investigate claims, process loss and data privacy.', href: '/compliance', icon: ShieldCheck },
    { title: 'Import production data', desc: 'Bring in factory reports from CSV or Excel.', href: '/imports', icon: FileSpreadsheet },
    { title: 'Configure your rules', desc: 'Manage process steps, certificates and fields.', href: '/settings', icon: Settings },
  ];

  return <div className="space-y-7">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">Your workspace</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172d25] sm:text-4xl">Supply chain overview</h1><p className="mt-2 text-sm text-slate-500">A clearer view of your materials, production and product passports.</p></div>
      <Link href="/trace" className="inline-flex items-center gap-2 rounded-xl bg-[#173e30] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#24583f]">Trace a lot <ArrowRight size={16} /></Link>
    </div>

    <section className="relative overflow-hidden rounded-2xl bg-[#183c30] px-6 py-7 text-white sm:px-8 sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-32 h-72 w-72 rounded-full border-[42px] border-white/[.04]" />
      <div className="relative flex flex-wrap items-end justify-between gap-5"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#bce6a8]">From source to finished product</p><h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Know the story behind every garment.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/75">Connect production records, verified evidence and product passports in one place.</p></div><Link href="/passport/DPP-2026-NW-001" target="_blank" className="inline-flex items-center gap-2 rounded-xl bg-[#c1e8ad] px-4 py-2.5 text-sm font-semibold text-[#173b2c] hover:bg-[#d4f1c5]">Explore a passport <ArrowRight size={16} /></Link></div>
    </section>

    {overview?.offlineMode && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><div className="flex items-start gap-3"><AlertTriangle size={19} className="mt-0.5 shrink-0" /><div><strong>Database unavailable</strong><p className="mt-1 text-xs leading-5">{overview.cache.diskEntries} cached passport snapshots are available. Other database-backed features may be unavailable.</p></div></div><Link href="/passport/DPP-2026-NW-001" className="font-semibold underline">Open sample passport</Link></div>}
    {error && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Could not load the workspace overview. Check the API connection and try refreshing.</div>}

    <section><div className="mb-4 flex items-end justify-between"><div><h2 className="text-lg font-bold text-slate-900">At a glance</h2><p className="mt-1 text-xs text-slate-500">Your current workspace activity</p></div></div>
      {loading && !overview ? <KpiGridSkeleton count={6} /> : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{metrics.map((metric) => { const Icon = metric.icon; return <Link href={metric.href} key={metric.label} className="card group p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"><div className="flex items-start justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef6ec] text-[#427454]"><Icon size={19} /></span><ArrowRight size={16} className="text-slate-300 transition group-hover:text-emerald-700" /></div><div className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{metric.value ?? '—'}</div><div className="mt-1 text-sm font-semibold text-slate-700">{metric.label}</div><div className="mt-1 text-xs text-slate-400">{metric.note}</div></Link>; })}</div>}
    </section>

    {alerts.length > 0 && <section className="card border-amber-200 p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><AlertTriangle size={18} className="text-amber-600" /> Certificate alerts</h2><p className="mt-1 text-xs text-slate-500">Certificates requiring your attention</p></div><Link href="/evidence" className="text-xs font-semibold text-emerald-700 hover:underline">Manage certificates →</Link></div><div className="divide-y divide-slate-100">{alerts.slice(0, 4).map((alert) => <div key={alert.id} className="flex items-center justify-between gap-3 py-3 text-xs"><div><span className="font-semibold text-slate-800">{alert.evidence.certificateNumber}</span><p className="mt-1 text-slate-500">{alert.message}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 font-semibold ${alert.daysRemaining <= 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>{alert.daysRemaining <= 0 ? 'Expired' : `${alert.daysRemaining} days left`}</span></div>)}</div></section>}

    <section><div className="mb-4"><h2 className="text-lg font-bold text-slate-900">Explore your workspace</h2><p className="mt-1 text-xs text-slate-500">Signed in as {user.name}. Use the audience selector to change your view.</p></div><div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{modules.map((module) => { const Icon = module.icon; return <Link key={module.href} href={module.href} className="card group flex items-start gap-4 p-5 transition hover:border-emerald-300 hover:shadow-md"><span className="rounded-xl bg-[#eef6ec] p-2.5 text-[#427454]"><Icon size={19} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{module.title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{module.desc}</span></span><ArrowRight size={16} className="mt-1 text-slate-300 group-hover:text-emerald-700" /></Link>; })}</div></section>
  </div>;
}
