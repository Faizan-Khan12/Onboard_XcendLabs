import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileText, CheckCircle, Clock, DollarSign, Download, ExternalLink, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/StatusBadge';
import axios from 'axios';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ClientPortalPage() {
  const { clientId, token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/portal/${clientId}/${token}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or expired portal link');
    } finally {
      setLoading(false);
    }
  }, [clientId, token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const timeAgo = (ts) => {
    if (!ts) return '-';
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  if (loading) return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
      <p className="text-sm text-zinc-400">Loading portal...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <Card className="max-w-md border-zinc-200 shadow-sm">
        <CardContent className="p-8 text-center">
          <FileText size={32} className="mx-auto text-zinc-300 mb-3" />
          <h2 className="text-lg font-semibold text-zinc-900" style={{ fontFamily: 'Outfit' }}>Portal Unavailable</h2>
          <p className="text-sm text-zinc-500 mt-1">{error}</p>
        </CardContent>
      </Card>
    </div>
  );

  const { client, contracts, payments } = data;

  return (
    <div className="min-h-screen bg-zinc-50" data-testid="client-portal-page">
      <div className="bg-white border-b border-zinc-200">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
            <FileText size={20} className="text-white" />
          </div>
          <div>
            <span className="text-lg font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit' }}>ClientFlow</span>
            <p className="text-xs text-zinc-500">Client Portal</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit' }}>
              Welcome, {client.name}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">View your contracts and payment history</p>
          </div>
          <StatusBadge status={client.status} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-zinc-200/80 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Email</p>
              <p className="text-sm font-medium text-zinc-900 mt-1">{client.email}</p>
            </CardContent>
          </Card>
          <Card className="border-zinc-200/80 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Company</p>
              <p className="text-sm font-medium text-zinc-900 mt-1">{client.company_name || '-'}</p>
            </CardContent>
          </Card>
          <Card className="border-zinc-200/80 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Member Since</p>
              <p className="text-sm font-medium text-zinc-900 mt-1">{timeAgo(client.created_at)}</p>
            </CardContent>
          </Card>
        </div>

        <Separator />

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 mb-4 flex items-center gap-2" style={{ fontFamily: 'Outfit' }}>
            <FileText size={18} className="text-indigo-600" /> Contracts
          </h2>
          {contracts.length === 0 ? (
            <Card className="border-zinc-200/80"><CardContent className="p-8 text-center text-sm text-zinc-400">No contracts yet</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {contracts.map(c => (
                <Card key={c.id} className="border-zinc-200/80 shadow-sm hover:shadow-md transition-shadow" data-testid={`portal-contract-${c.id}`}>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center">
                          <FileText size={18} className="text-zinc-500" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-zinc-900">{c.title}</p>
                          <p className="text-xs text-zinc-500">{timeAgo(c.created_at)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={c.status} />
                        <div className="flex gap-1">
                          {c.status !== 'signed' && (
                            <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 h-8" data-testid={`portal-sign-btn-${c.id}`}>
                              <a href={`/sign/${c.signing_token}`}>Sign <ArrowRight size={14} className="ml-1" /></a>
                            </Button>
                          )}
                          <Button asChild variant="outline" size="sm" className="h-8" data-testid={`portal-pdf-btn-${c.id}`}>
                            <a href={`${API_URL}/signing/${c.signing_token}/pdf`} target="_blank" rel="noopener noreferrer">
                              <Download size={14} className="mr-1" /> PDF
                            </a>
                          </Button>
                        </div>
                      </div>
                    </div>
                    {c.signature && (
                      <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center gap-2">
                        <CheckCircle size={14} className="text-emerald-500" />
                        <span className="text-xs text-zinc-500">Signed by {c.signature.signer_name} on {timeAgo(c.signature.signed_at)}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <Separator />

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 mb-4 flex items-center gap-2" style={{ fontFamily: 'Outfit' }}>
            <DollarSign size={18} className="text-indigo-600" /> Payment History
          </h2>
          {payments.length === 0 ? (
            <Card className="border-zinc-200/80"><CardContent className="p-8 text-center text-sm text-zinc-400">No payments yet</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {payments.map(p => (
                <Card key={p.id} className="border-zinc-200/80 shadow-sm" data-testid={`portal-payment-${p.id}`}>
                  <CardContent className="p-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center">
                        <DollarSign size={18} className="text-zinc-500" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 font-mono">${Number(p.amount).toFixed(2)} {p.currency?.toUpperCase()}</p>
                        <p className="text-xs text-zinc-500">{timeAgo(p.created_at)}</p>
                      </div>
                    </div>
                    <StatusBadge status={p.payment_status} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
