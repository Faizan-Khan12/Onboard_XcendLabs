import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, CheckCircle, DollarSign, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import api from '@/lib/api';

function MetricCard({ title, value, icon: Icon, color }) {
  return (
    <Card className="border-zinc-200 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-zinc-500">{title}</p>
            <p className="text-3xl font-semibold tracking-tight mt-1 text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              {value}
            </p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
            <Icon size={22} strokeWidth={1.5} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/metrics')
      .then(res => setMetrics(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse" data-testid="dashboard-loading">
        <div className="h-8 w-48 bg-zinc-200 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-zinc-200 rounded-lg" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Dashboard</h1>
        <p className="text-sm text-zinc-500 mt-1">Overview of your agency operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard title="Total Clients" value={metrics?.total_clients || 0} icon={Users} color="bg-indigo-50 text-indigo-600" />
        <MetricCard title="Pending Contracts" value={metrics?.pending_contracts || 0} icon={FileText} color="bg-amber-50 text-amber-600" />
        <MetricCard title="Signed Contracts" value={metrics?.signed_contracts || 0} icon={CheckCircle} color="bg-emerald-50 text-emerald-600" />
        <MetricCard
          title="Revenue"
          value={`$${(metrics?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="bg-blue-50 text-blue-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-zinc-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-zinc-900">Recent Contracts</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {(!metrics?.recent_contracts || metrics.recent_contracts.length === 0) ? (
              <p className="text-sm text-zinc-400 py-4 text-center">No contracts yet</p>
            ) : (
              <div className="space-y-3">
                {metrics.recent_contracts.map((c, i) => (
                  <div key={c.id} className="flex items-center justify-between py-2 border-b border-zinc-50 last:border-0 animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center">
                        <FileText size={14} className="text-zinc-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-900">{c.title}</p>
                        <p className="text-xs text-zinc-400">{timeAgo(c.created_at)}</p>
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-zinc-200 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-zinc-900">Recent Activity</CardTitle>
              <Link to="/clients" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                View all <ArrowRight size={12} />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {(!metrics?.recent_activities || metrics.recent_activities.length === 0) ? (
              <p className="text-sm text-zinc-400 py-4 text-center">No activity yet</p>
            ) : (
              <div className="space-y-3">
                {metrics.recent_activities.map((a, i) => (
                  <div key={a.id} className="flex items-center gap-3 py-2 border-b border-zinc-50 last:border-0 animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-700">
                        {actionLabels[a.action] || a.action}
                        {a.details?.name && <span className="font-medium text-zinc-900"> - {a.details.name}</span>}
                      </p>
                      <p className="text-xs text-zinc-400">{timeAgo(a.created_at)}</p>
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
