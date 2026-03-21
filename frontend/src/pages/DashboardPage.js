import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, CheckCircle, DollarSign, ArrowRight, TrendingUp, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { usePolling } from '@/lib/useRealtime';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api from '@/lib/api';

function MetricCard({ title, value, icon: Icon, color, accent }) {
  return (
    <Card className="border-zinc-200/80 shadow-sm hover:shadow-md transition-all duration-200 group">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{title}</p>
            <p className="text-3xl font-bold tracking-tight mt-2 text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              {value}
            </p>
          </div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color} transition-transform duration-200 group-hover:scale-110`}>
            <Icon size={20} strokeWidth={1.8} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const CHART_COLORS = ['#818cf8', '#f59e0b', '#10b981', '#f43f5e'];

export default function DashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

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

  const chartData = metrics ? [
    { name: 'Draft', value: Math.max(0, (metrics.pending_contracts || 0) - (metrics.signed_contracts || 0)), color: '#818cf8' },
    { name: 'Signed', value: metrics.signed_contracts || 0, color: '#10b981' },
  ].filter(d => d.value > 0) : [];

  if (loading) {
    return (
      <div className="space-y-6" data-testid="dashboard-loading">
        <div className="h-8 w-48 bg-zinc-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-zinc-200 rounded-xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Dashboard</h1>
        <p className="text-sm text-zinc-500 mt-1">Real-time overview of your agency operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard title="Total Clients" value={metrics?.total_clients || 0} icon={Users} color="bg-indigo-50 text-indigo-600" />
        <MetricCard title="Pending" value={metrics?.pending_contracts || 0} icon={Clock} color="bg-amber-50 text-amber-600" />
        <MetricCard title="Signed" value={metrics?.signed_contracts || 0} icon={CheckCircle} color="bg-emerald-50 text-emerald-600" />
        <MetricCard
          title="Revenue"
          value={`$${(metrics?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 0 })}`}
          icon={DollarSign}
          color="bg-blue-50 text-blue-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="border-zinc-200/80 shadow-sm lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <TrendingUp size={15} className="text-indigo-600" /> Contract Status
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {chartData.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-sm text-zinc-400">No contracts yet</div>
            ) : (
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="value" strokeWidth={0}>
                      {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(val, name) => [val, name]} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e4e4e7' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex items-center justify-center gap-4 -mt-2">
                  {chartData.map(d => (
                    <div key={d.name} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                      <span className="text-xs text-zinc-500">{d.name} ({d.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-zinc-200/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-zinc-900">Recent Contracts</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {(!metrics?.recent_contracts || metrics.recent_contracts.length === 0) ? (
              <p className="text-sm text-zinc-400 py-6 text-center">No contracts yet</p>
            ) : (
              <div className="space-y-2.5">
                {metrics.recent_contracts.map((c, i) => (
                  <div key={c.id} className="flex items-center justify-between py-2 border-b border-zinc-50 last:border-0 animate-fade-in-up" style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">
                        <FileText size={13} className="text-zinc-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 truncate">{c.title}</p>
                        <p className="text-[11px] text-zinc-400">{timeAgo(c.created_at)}</p>
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-zinc-200/80 shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-zinc-900">Recent Activity</CardTitle>
              <Link to="/clients" className="text-[11px] text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-0.5">
                View all <ArrowRight size={11} />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {(!metrics?.recent_activities || metrics.recent_activities.length === 0) ? (
              <p className="text-sm text-zinc-400 py-6 text-center">No activity yet</p>
            ) : (
              <div className="space-y-2.5">
                {metrics.recent_activities.slice(0, 8).map((a, i) => (
                  <div key={a.id} className="flex items-center gap-2.5 py-1.5 animate-fade-in-up" style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-700 truncate">
                        {actionLabels[a.action] || a.action}
                        {a.details?.name && <span className="font-medium text-zinc-900"> - {a.details.name}</span>}
                      </p>
                      <p className="text-[11px] text-zinc-400">{timeAgo(a.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
