import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import api from '@/lib/api';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
    api.get(`/clients?${params}`)
      .then(res => setClients(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, statusFilter]);

  return (
    <div className="space-y-6" data-testid="clients-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Clients</h1>
          <p className="text-sm text-zinc-500 mt-1">{clients.length} total clients</p>
        </div>
        <Button asChild className="bg-indigo-600 hover:bg-indigo-700" data-testid="add-client-btn">
          <Link to="/clients/new"><Plus size={16} className="mr-2" />Add Client</Link>
        </Button>
      </div>

      <Card className="border-zinc-200 shadow-sm">
        <div className="p-4 border-b border-zinc-100 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              placeholder="Search clients..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
              data-testid="client-search-input"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="status-filter-select">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-zinc-400">Loading...</div>
          ) : clients.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-zinc-400">No clients found</p>
              <Button asChild variant="link" className="text-indigo-600 mt-2">
                <Link to="/clients/new">Add your first client</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-zinc-500 font-medium">Name</TableHead>
                  <TableHead className="text-zinc-500 font-medium">Email</TableHead>
                  <TableHead className="text-zinc-500 font-medium">Company</TableHead>
                  <TableHead className="text-zinc-500 font-medium">Amount</TableHead>
                  <TableHead className="text-zinc-500 font-medium">Status</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((c, i) => (
                  <TableRow
                    key={c.id}
                    className="cursor-pointer hover:bg-zinc-50/80 transition-colors animate-fade-in-up"
                    style={{ animationDelay: `${i * 30}ms` }}
                    onClick={() => navigate(`/clients/${c.id}`)}
                    data-testid={`client-row-${c.id}`}
                  >
                    <TableCell className="font-medium text-zinc-900">{c.name}</TableCell>
                    <TableCell className="text-zinc-600">{c.email}</TableCell>
                    <TableCell className="text-zinc-600">{c.company_name || '-'}</TableCell>
                    <TableCell className="text-zinc-600 font-mono text-sm">
                      {c.payment_amount ? `$${Number(c.payment_amount).toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell><ChevronRight size={16} className="text-zinc-300" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
