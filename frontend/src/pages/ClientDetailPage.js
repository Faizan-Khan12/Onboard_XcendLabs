import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Send, Copy, CreditCard, Trash2, ExternalLink, Download, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/StatusBadge';
import { usePolling } from '@/lib/useRealtime';
import { toast } from 'sonner';
import api from '@/lib/api';

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);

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

  // Polling for realtime updates
  usePolling(fetchData, 8000, [id]);

  const copySigningLink = (token) => {
    const url = `${window.location.origin}/sign/${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Signing link copied!');
  };

  const copyPortalLink = async () => {
    try {
      const res = await api.get(`/portal/link/${id}`);
      const url = `${window.location.origin}/portal/${id}/${res.data.token}`;
      navigator.clipboard.writeText(url);
      toast.success('Client portal link copied!');
    } catch { toast.error('Failed to generate portal link'); }
  };

  const downloadPdf = (contractId) => {
    const token = localStorage.getItem('auth_token');
    window.open(`${process.env.REACT_APP_BACKEND_URL}/api/contracts/${contractId}/pdf?token=${token}`, '_blank');
  };

  const markContractSent = async (contractId) => {
    try {
      await api.put(`/contracts/${contractId}/send`);
      toast.success('Contract marked as sent');
      fetchData();
    } catch {
      toast.error('Failed to update contract');
    }
  };

  const initiatePayment = async (contract) => {
    setPaymentLoading(true);
    try {
      const res = await api.post('/payments/checkout', {
        client_id: id,
        contract_id: contract.id,
        origin_url: window.location.origin,
      });
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Payment failed');
    } finally {
      setPaymentLoading(false);
    }
  };

  const deleteClient = async () => {
    if (!window.confirm('Delete this client and all related data?')) return;
    try {
      await api.delete(`/clients/${id}`);
      toast.success('Client deleted');
      navigate('/clients');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const timeAgo = (ts) => {
    if (!ts) return '-';
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  if (loading) return <div className="p-8 text-center text-zinc-400">Loading...</div>;
  if (!data) return null;

  const { client, contracts, payments, activities } = data;

  return (
    <div className="space-y-6" data-testid="client-detail-page">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/clients')} data-testid="back-to-clients-btn">
            <ArrowLeft size={16} className="mr-1" /> Back
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>{client.name}</h1>
            <p className="text-sm text-zinc-500">{client.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={client.status} />
          <Button variant="outline" size="sm" onClick={copyPortalLink} data-testid="portal-link-btn">
            <Globe size={14} className="mr-1" /> Portal Link
          </Button>
          <Button variant="outline" size="sm" className="text-rose-600 border-rose-200 hover:bg-rose-50" onClick={deleteClient} data-testid="delete-client-btn">
            <Trash2 size={14} className="mr-1" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-zinc-200 shadow-sm">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Phone</p>
            <p className="text-sm font-medium text-zinc-900 mt-1">{client.phone || '-'}</p>
          </CardContent>
        </Card>
        <Card className="border-zinc-200 shadow-sm">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Company</p>
            <p className="text-sm font-medium text-zinc-900 mt-1">{client.company_name || '-'}</p>
          </CardContent>
        </Card>
        <Card className="border-zinc-200 shadow-sm">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Payment Amount</p>
            <p className="text-sm font-medium text-zinc-900 mt-1 font-mono">
              {client.payment_amount ? `$${Number(client.payment_amount).toFixed(2)}` : '-'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="contracts">
        <TabsList>
          <TabsTrigger value="contracts" data-testid="contracts-tab">Contracts ({contracts.length})</TabsTrigger>
          <TabsTrigger value="payments" data-testid="payments-tab">Payments ({payments.length})</TabsTrigger>
          <TabsTrigger value="activity" data-testid="activity-tab">Activity ({activities.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="contracts" className="mt-4">
          <Card className="border-zinc-200 shadow-sm">
            <CardContent className="p-0">
              {contracts.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400">No contracts</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-zinc-500 font-medium">Title</TableHead>
                      <TableHead className="text-zinc-500 font-medium">Status</TableHead>
                      <TableHead className="text-zinc-500 font-medium">Created</TableHead>
                      <TableHead className="text-zinc-500 font-medium text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contracts.map(c => (
                      <TableRow key={c.id} data-testid={`contract-row-${c.id}`}>
                        <TableCell className="font-medium text-zinc-900">
                          <div className="flex items-center gap-2">
                            <FileText size={14} className="text-zinc-400" />
                            {c.title}
                          </div>
                        </TableCell>
                        <TableCell><StatusBadge status={c.status} /></TableCell>
                        <TableCell className="text-zinc-500 text-sm">{timeAgo(c.created_at)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => copySigningLink(c.signing_token)} data-testid={`copy-link-btn-${c.id}`}>
                              <Copy size={14} className="mr-1" /> Copy Link
                            </Button>
                            {c.status === 'draft' && (
                              <Button variant="ghost" size="sm" onClick={() => markContractSent(c.id)} data-testid={`send-contract-btn-${c.id}`}>
                                <Send size={14} className="mr-1" /> Mark Sent
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" asChild data-testid={`view-contract-btn-${c.id}`}>
                              <a href={`/sign/${c.signing_token}`} target="_blank" rel="noopener noreferrer">
                                <ExternalLink size={14} className="mr-1" /> View
                              </a>
                            </Button>
                            <Button variant="ghost" size="sm" asChild data-testid={`pdf-btn-${c.id}`}>
                              <a href={`${process.env.REACT_APP_BACKEND_URL}/api/signing/${c.signing_token}/pdf`} target="_blank" rel="noopener noreferrer">
                                <Download size={14} className="mr-1" /> PDF
                              </a>
                            </Button>
                            {c.status === 'signed' && client.payment_amount > 0 && (
                              <Button variant="ghost" size="sm" className="text-indigo-600" onClick={() => initiatePayment(c)} disabled={paymentLoading} data-testid={`payment-btn-${c.id}`}>
                                <CreditCard size={14} className="mr-1" /> {paymentLoading ? 'Processing...' : 'Payment'}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <Card className="border-zinc-200 shadow-sm">
            <CardContent className="p-0">
              {payments.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400">No payments yet</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-zinc-500 font-medium">Amount</TableHead>
                      <TableHead className="text-zinc-500 font-medium">Status</TableHead>
                      <TableHead className="text-zinc-500 font-medium">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map(p => (
                      <TableRow key={p.id} data-testid={`payment-row-${p.id}`}>
                        <TableCell className="font-mono font-medium text-zinc-900">${Number(p.amount).toFixed(2)}</TableCell>
                        <TableCell><StatusBadge status={p.payment_status} /></TableCell>
                        <TableCell className="text-zinc-500 text-sm">{timeAgo(p.created_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card className="border-zinc-200 shadow-sm">
            <CardContent className="pt-4">
              {activities.length === 0 ? (
                <div className="p-4 text-center text-sm text-zinc-400">No activity yet</div>
              ) : (
                <div className="space-y-3">
                  {activities.map(a => (
                    <div key={a.id} className="flex items-start gap-3 pb-3 border-b border-zinc-50 last:border-0">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 shrink-0" />
                      <div>
                        <p className="text-sm text-zinc-700">{a.action.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-zinc-400">{timeAgo(a.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
