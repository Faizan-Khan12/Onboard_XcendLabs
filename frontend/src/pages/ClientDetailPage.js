import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Send, Copy, CreditCard, Trash2, ExternalLink, Download, Globe } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { usePolling } from '@/lib/useRealtime';
import { toast } from 'sonner';
import api from '@/lib/api';

const mn = { fontFamily: 'Manrope, sans-serif' };
const pf = { fontFamily: 'Playfair Display, serif' };
const mono = { fontFamily: 'JetBrains Mono, monospace' };

function ActionBtn({ onClick, icon: Icon, label, variant = 'default', href, target }) {
  const base = "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors";
  const styles = {
    default: {
      borderColor: 'var(--c-border)',
      color: 'var(--c-secondary)',
      background: 'var(--c-surface-input)',
    },
    indigo:  { borderColor: 'rgba(79,70,229,0.4)', color: '#818cf8', background: 'var(--c-surface-input)' },
    danger:  { borderColor: 'rgba(248,113,113,0.2)', color: '#f87171', background: 'var(--c-surface-input)' },
  };

  const hoverClass = {
    default: 'hover:text-[var(--c-primary)] hover:border-[var(--c-tertiary)]',
    indigo:  'hover:bg-[#4f46e5]/10',
    danger:  'hover:bg-[#F87171]/10',
  };

  if (href) {
    return (
      <a href={href} target={target} rel="noopener noreferrer"
        className={`${base} ${hoverClass[variant]}`}
        style={{ ...mn, ...styles[variant] }}>
        <Icon size={12} /> {label}
      </a>
    );
  }
  return (
    <button onClick={onClick}
      className={`${base} ${hoverClass[variant]}`}
      style={{ ...mn, ...styles[variant] }}>
      <Icon size={12} /> {label}
    </button>
  );
}

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('contracts');

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get(`/clients/${id}`);
      setData(res.data);
    } catch {
      toast.error('Client not found');
      navigate('/clients');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);
  usePolling(fetchData, 8000, [id]);

  const copySigningLink = (token) => {
    navigator.clipboard.writeText(`${window.location.origin}/sign/${token}`);
    toast.success('Signing link copied!');
  };

  const copyPortalLink = async () => {
    try {
      const res = await api.get(`/portal/link/${id}`);
      navigator.clipboard.writeText(`${window.location.origin}/portal/${id}/${res.data.token}`);
      toast.success('Client portal link copied!');
    } catch { toast.error('Failed to generate portal link'); }
  };

  const markContractSent = async (contractId) => {
    try {
      await api.put(`/contracts/${contractId}/send`);
      toast.success('Contract marked as sent');
      fetchData();
    } catch { toast.error('Failed to update contract'); }
  };

  const initiatePayment = async (contract) => {
    setPaymentLoading(true);
    try {
      const res = await api.post('/payments/checkout', { client_id: id, contract_id: contract.id, origin_url: window.location.origin });
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Payment failed');
    } finally { setPaymentLoading(false); }
  };

  const deleteClient = async () => {
    if (!window.confirm('Delete this client and all related data?')) return;
    try {
      await api.delete(`/clients/${id}`);
      toast.success('Client deleted');
      navigate('/clients');
    } catch { toast.error('Failed to delete'); }
  };

  const timeAgo = (ts) => {
    if (!ts) return '—';
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  if (loading) return <div className="p-8 text-center text-[var(--c-tertiary)]" style={mn}>Loading...</div>;
  if (!data) return null;

  const { client, contracts, payments, activities } = data;

  const tabs = [
    { key: 'contracts', label: `Contracts (${contracts.length})` },
    { key: 'payments', label: `Payments (${payments.length})` },
    { key: 'activity', label: `Activity (${activities.length})` },
  ];

  return (
    <div className="space-y-8" data-testid="client-detail-page">
      {/* Back */}
      <button
        onClick={() => navigate('/clients')}
        className="flex items-center gap-2 text-sm text-[var(--c-tertiary)] hover:text-[var(--c-primary)] transition-colors"
        style={mn}
        data-testid="back-to-clients-btn"
      >
        <ArrowLeft size={14} /> Back to Clients
      </button>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-normal text-[var(--c-primary)] tracking-tight" style={pf}>
            {client.name}
          </h1>
          <p className="text-sm text-[var(--c-secondary)] mt-1" style={mn}>{client.email}</p>
        </div>
        <div className="flex items-center gap-2.5 pt-1">
          <StatusBadge status={client.status} />
          <button
            onClick={copyPortalLink}
            className="flex items-center gap-1.5 px-3.5 py-2 border text-xs transition-colors hover:text-[var(--c-primary)]"
            style={{ ...mn, borderColor: 'var(--c-border)', color: 'var(--c-secondary)', background: 'var(--c-surface)' }}
            data-testid="portal-link-btn"
          >
            <Globe size={13} /> Portal Link
          </button>
          <button
            onClick={deleteClient}
            className="flex items-center gap-1.5 px-3.5 py-2 border text-xs transition-colors hover:bg-[#F87171]/10"
            style={{ ...mn, borderColor: 'rgba(248,113,113,0.2)', color: '#f87171', background: 'var(--c-surface)' }}
            data-testid="delete-client-btn"
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[var(--c-border)]">
        {[
          { label: 'PHONE', value: client.phone || '—', isMono: false },
          { label: 'COMPANY', value: client.company_name || '—', isMono: false },
          { label: 'PAYMENT AMOUNT', value: client.payment_amount ? `$${Number(client.payment_amount).toFixed(2)}` : '—', isMono: true },
        ].map(({ label, value, isMono }) => (
          <div key={label} className="border border-[var(--c-border)] p-5" style={{ background: 'var(--c-surface)' }}>
            <p className="text-[10px] font-semibold text-[var(--c-muted)] uppercase tracking-widest mb-2" style={mn}>{label}</p>
            <p className="text-sm font-medium text-[var(--c-primary)]" style={isMono ? mono : mn}>{value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div>
        <div className="flex border-b border-[var(--c-border)]">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              data-testid={`${t.key}-tab`}
              className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === t.key
                  ? 'border-[#4f46e5] text-[var(--c-primary)]'
                  : 'border-transparent text-[var(--c-tertiary)] hover:text-[var(--c-primary)]'
              }`}
              style={mn}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Contracts tab */}
        {activeTab === 'contracts' && (
          <div className="border border-[var(--c-border)] border-t-0" style={{ background: 'var(--c-surface)' }}>
            <div
              className="grid grid-cols-[1fr_130px_130px_auto] border-b border-[var(--c-border)] px-6 py-3"
              style={{ background: 'var(--c-surface-stripe)' }}
            >
              {['TITLE', 'STATUS', 'CREATED', 'ACTIONS'].map(h => (
                <span key={h} className="text-[10px] font-semibold text-[var(--c-muted)] tracking-widest" style={mn}>{h}</span>
              ))}
            </div>
            {contracts.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-[var(--c-muted)]" style={mn}>No contracts</div>
            ) : contracts.map(c => (
              <div key={c.id} className="grid grid-cols-[1fr_130px_130px_auto] items-center px-6 py-3.5 border-b border-[var(--c-border)] last:border-0" data-testid={`contract-row-${c.id}`}>
                <div className="flex items-center gap-2.5">
                  <FileText size={13} className="text-[var(--c-muted)] shrink-0" />
                  <span className="text-sm text-[var(--c-primary)]" style={mn}>{c.title}</span>
                </div>
                <div><StatusBadge status={c.status} /></div>
                <span className="text-xs text-[var(--c-tertiary)]" style={mn}>{timeAgo(c.created_at)}</span>
                <div className="flex items-center gap-1.5">
                  <ActionBtn icon={Copy} label="Copy" onClick={() => copySigningLink(c.signing_token)} />
                  {c.status === 'draft' && (
                    <ActionBtn icon={Send} label="Send" onClick={() => markContractSent(c.id)} />
                  )}
                  <ActionBtn icon={ExternalLink} label="View" href={`/sign/${c.signing_token}`} target="_blank" />
                  <ActionBtn icon={Download} label="PDF" href={`${process.env.REACT_APP_BACKEND_URL}/api/signing/${c.signing_token}/pdf`} target="_blank" />
                  {c.status === 'signed' && client.payment_amount > 0 && (
                    <ActionBtn icon={CreditCard} label={paymentLoading ? '...' : 'Pay'} onClick={() => initiatePayment(c)} variant="indigo" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Payments tab */}
        {activeTab === 'payments' && (
          <div className="border border-[var(--c-border)] border-t-0" style={{ background: 'var(--c-surface)' }}>
            <div
              className="grid grid-cols-[1fr_160px_160px] border-b border-[var(--c-border)] px-6 py-3"
              style={{ background: 'var(--c-surface-stripe)' }}
            >
              {['AMOUNT', 'STATUS', 'DATE'].map(h => (
                <span key={h} className="text-[10px] font-semibold text-[var(--c-muted)] tracking-widest" style={mn}>{h}</span>
              ))}
            </div>
            {payments.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-[var(--c-muted)]" style={mn}>No payments yet</div>
            ) : payments.map(p => (
              <div key={p.id} className="grid grid-cols-[1fr_160px_160px] items-center px-6 py-3.5 border-b border-[var(--c-border)] last:border-0" data-testid={`payment-row-${p.id}`}>
                <span className="text-sm text-[var(--c-primary)]" style={mono}>${Number(p.amount).toFixed(2)}</span>
                <StatusBadge status={p.payment_status} />
                <span className="text-xs text-[var(--c-tertiary)]" style={mn}>{timeAgo(p.created_at)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Activity tab */}
        {activeTab === 'activity' && (
          <div className="border border-[var(--c-border)] border-t-0 p-6" style={{ background: 'var(--c-surface)' }}>
            {activities.length === 0 ? (
              <div className="text-center text-sm text-[var(--c-muted)]" style={mn}>No activity yet</div>
            ) : (
              <div className="space-y-4">
                {activities.map(a => (
                  <div key={a.id} className="flex items-start gap-3 pb-4 border-b border-[var(--c-border)] last:border-0" data-testid={`activity-row-${a.id}`}>
                    <div className="w-1.5 h-1.5 bg-[#4f46e5] shrink-0 mt-1.5" />
                    <div>
                      <p className="text-sm text-[var(--c-primary)]" style={mn}>{a.action.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-[var(--c-tertiary)] mt-0.5" style={mn}>{timeAgo(a.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
