import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, Check, DollarSign, ArrowRight, Timer } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { usePolling } from '@/lib/useRealtime';
import { useTheme } from '@/lib/theme';
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import api from '@/lib/api';

function MetricCard({ title, value, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="border border-[var(--c-border)] p-5" style={{ background: 'var(--c-surface)' }}>
      <div className="flex items-start justify-between mb-4">
        <div className={`w-9 h-9 flex items-center justify-center ${iconBg}`}>
          <Icon size={16} strokeWidth={1.5} className={iconColor} />
        </div>
      </div>
      <p className="text-3xl font-normal text-[var(--c-primary)] tracking-tight" style={{ fontFamily: 'Playfair Display, serif' }}>
        {value}
      </p>
      <p className="text-[10px] font-semibold text-[var(--c-tertiary)] uppercase tracking-widest mt-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
        {title}
      </p>
    </div>
  );
}

const actionLabels = {
  client_created: 'New client added',
  contract_generated: 'Contract generated',
  contract_sent: 'Contract sent',
  contract_signed: 'Contract signed',
  client_updated: 'Client updated',
  client_deleted: 'Client deleted',
  payment_initiated: 'Payment initiated',
  admin_role_changed: 'Role updated',
  admin_record_updated: 'Record edited',
};

export default function DashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/metrics');
      setMetrics(res.data);
    } catch {}
    setLoading(false);
  }, []);

  usePolling(fetchMetrics, 10000);

  const timeAgo = (ts) => {
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const tickColor = theme === 'light' ? '#6B6965' : '#999999';
  const tooltipBg = theme === 'light' ? '#FFFFFF' : '#0A0A0A';
  const tooltipBorder = theme === 'light' ? '#E2DED6' : '#2A2A2A';

  if (loading) {
    return (
      <div className="space-y-6" data-testid="dashboard-loading">
        <div className="h-8 w-48 bg-[var(--c-border)] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--c-border)]">
          {[1,2,3,4].map(i => <div key={i} className="h-32 animate-pulse" style={{ background: 'var(--c-surface)' }} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-5xl font-normal text-[var(--c-primary)] tracking-tight" style={{ fontFamily: 'Playfair Display, serif' }}>
            Dashboard
          </h1>
          <p className="text-sm text-[var(--c-secondary)] mt-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Real-time overview of your agency operations
          </p>
        </div>
        <p className="text-sm text-[var(--c-tertiary)] pb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
          {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--c-border)]">
        <MetricCard
          title="Total Clients"
          value={metrics?.total_clients ?? 0}
          icon={Users}
          iconBg="bg-[#4f46e5]/10"
          iconColor="text-indigo-400"
        />
        <MetricCard
          title="Pending"
          value={metrics?.pending_contracts ?? 0}
          icon={Timer}
          iconBg="bg-[#FBBF24]/10"
          iconColor="text-amber-400"
        />
        <MetricCard
          title="Signed"
          value={metrics?.signed_contracts ?? 0}
          icon={Check}
          iconBg="bg-[#4ADE80]/10"
          iconColor="text-emerald-400"
        />
        <MetricCard
          title="Revenue"
          value={`$${(metrics?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 0 })}`}
          icon={DollarSign}
          iconBg="bg-[#60A5FA]/10"
          iconColor="text-blue-400"
        />
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-[var(--c-border)]">
        {/* Chart */}
        <div className="lg:col-span-2 border border-[var(--c-border)] p-6" style={{ background: 'var(--c-surface)' }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-normal text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>
              Contract Status
            </h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-[var(--c-muted)]" />
                <span className="text-[11px] text-[var(--c-tertiary)]" style={{ fontFamily: 'Manrope, sans-serif' }}>Draft</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-[#4f46e5]" />
                <span className="text-[11px] text-[var(--c-tertiary)]" style={{ fontFamily: 'Manrope, sans-serif' }}>Signed</span>
              </div>
            </div>
          </div>
          {!metrics?.recent_contracts?.length ? (
            <div className="h-40 flex items-center justify-center text-sm text-[var(--c-muted)]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              No contracts yet
            </div>
          ) : (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: 'Draft', value: Math.max(0, (metrics?.pending_contracts || 0) - (metrics?.signed_contracts || 0)) },
                  { name: 'Sent', value: metrics?.pending_contracts || 0 },
                  { name: 'Signed', value: metrics?.signed_contracts || 0 },
                  { name: 'Total', value: metrics?.total_clients || 0 },
                ]} barSize={28}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: tickColor, fontFamily: 'Manrope' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 0, fontSize: 12, fontFamily: 'Manrope' }}
                    itemStyle={{ color: theme === 'light' ? '#1A1917' : '#FAF8F5' }}
                    cursor={{ fill: theme === 'light' ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)' }}
                  />
                  <Bar dataKey="value" fill="#4f46e5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Activity */}
        <div className="border border-[var(--c-border)] p-6" style={{ background: 'var(--c-surface)' }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-normal text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>
              Recent Activity
            </h2>
            <Link to="/clients" className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
              View all <ArrowRight size={10} />
            </Link>
          </div>
          {(!metrics?.recent_activities || metrics.recent_activities.length === 0) ? (
            <p className="text-sm text-[var(--c-muted)] text-center py-6" style={{ fontFamily: 'Manrope, sans-serif' }}>No activity yet</p>
          ) : (
            <div className="space-y-3.5">
              {metrics.recent_activities.slice(0, 6).map((a) => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#4f46e5] shrink-0 mt-1.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[var(--c-primary)] leading-relaxed" style={{ fontFamily: 'Manrope, sans-serif' }}>
                      {actionLabels[a.action] || a.action}
                      {a.details?.name && <span className="text-[var(--c-secondary)]"> — {a.details.name}</span>}
                    </p>
                    <p className="text-[10px] text-[var(--c-tertiary)] mt-0.5" style={{ fontFamily: 'Manrope, sans-serif' }}>{timeAgo(a.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Contracts Table */}
      <div className="border border-[var(--c-border)]" style={{ background: 'var(--c-surface)' }}>
        <div className="border-b border-[var(--c-border)] px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-normal text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>Recent Contracts</h2>
        </div>
        <div
          className="grid grid-cols-[1fr_140px_140px] border-b border-[var(--c-border)] px-6 py-3"
          style={{ background: 'var(--c-surface-stripe)' }}
        >
          {['CONTRACT', 'STATUS', 'CREATED'].map(h => (
            <span key={h} className="text-[10px] font-semibold text-[var(--c-muted)] tracking-widest" style={{ fontFamily: 'Manrope, sans-serif' }}>{h}</span>
          ))}
        </div>
        {(!metrics?.recent_contracts || metrics.recent_contracts.length === 0) ? (
          <div className="px-6 py-8 text-center text-sm text-[var(--c-muted)]" style={{ fontFamily: 'Manrope, sans-serif' }}>No contracts yet</div>
        ) : (
          metrics.recent_contracts.map((c) => (
            <div
              key={c.id}
              className="grid grid-cols-[1fr_140px_140px] px-6 py-3.5 border-b border-[var(--c-border)] last:border-0 hover:bg-[var(--c-hover)] transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText size={13} className="text-[var(--c-muted)] shrink-0" />
                <span className="text-sm text-[var(--c-primary)] truncate" style={{ fontFamily: 'Manrope, sans-serif' }}>{c.title}</span>
              </div>
              <div><StatusBadge status={c.status} /></div>
              <span className="text-xs text-[var(--c-tertiary)] self-center" style={{ fontFamily: 'Manrope, sans-serif' }}>{timeAgo(c.created_at)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
