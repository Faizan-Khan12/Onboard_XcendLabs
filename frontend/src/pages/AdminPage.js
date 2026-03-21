import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Shield, Users, Database, Trash2, Pencil, Search, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

const ADMIN_TABLES = ["team_users", "clients", "contracts", "signatures", "contract_status_events", "payment_transactions", "notifications", "activity_logs"];

function UserManagement() {
  const [users, setUsers] = useState([]);
  const { user: currentUser } = useAuth();

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data);
    } catch { toast.error('Failed to load users'); }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const updateRole = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole });
      toast.success('Role updated');
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success('User deleted');
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  return (
    <Card className="border-zinc-200/80 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Users size={16} className="text-indigo-600" /> Team Members ({users.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50/50 hover:bg-zinc-50/50">
              <TableHead className="text-zinc-500 font-medium text-xs uppercase tracking-wider">Name</TableHead>
              <TableHead className="text-zinc-500 font-medium text-xs uppercase tracking-wider">Email</TableHead>
              <TableHead className="text-zinc-500 font-medium text-xs uppercase tracking-wider">Role</TableHead>
              <TableHead className="text-zinc-500 font-medium text-xs uppercase tracking-wider text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map(u => (
              <TableRow key={u.id} data-testid={`admin-user-row-${u.id}`}>
                <TableCell className="font-medium text-zinc-900">{u.name}</TableCell>
                <TableCell className="text-zinc-600 text-sm">{u.email}</TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v) => updateRole(u.id, v)} disabled={u.id === currentUser?.id}>
                    <SelectTrigger className="w-28 h-8 text-xs" data-testid={`role-select-${u.id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="member">Member</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-right">
                  {u.id !== currentUser?.id && (
                    <Button variant="ghost" size="sm" className="text-rose-500 hover:text-rose-700 hover:bg-rose-50" onClick={() => deleteUser(u.id)} data-testid={`delete-user-btn-${u.id}`}>
                      <Trash2 size={14} />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function DatabaseBrowser() {
  const [table, setTable] = useState('clients');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [editData, setEditData] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/table/${table}`);
      setRecords(res.data);
    } catch { toast.error('Failed to load records'); }
    setLoading(false);
  }, [table]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleEdit = (record) => {
    setEditRecord(record);
    setEditData({ ...record });
  };

  const handleSave = async () => {
    try {
      await api.put(`/admin/table/${table}/${editRecord.id}`, editData);
      toast.success('Record updated');
      setEditRecord(null);
      fetchRecords();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed to update'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record permanently?')) return;
    try {
      await api.delete(`/admin/table/${table}/${id}`);
      toast.success('Record deleted');
      fetchRecords();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  const columns = records.length > 0 ? Object.keys(records[0]).filter(k => !['password_hash', 'content', 'signature_data', 'metadata', 'details'].includes(k)) : [];

  const filteredRecords = searchTerm
    ? records.filter(r => JSON.stringify(r).toLowerCase().includes(searchTerm.toLowerCase()))
    : records;

  return (
    <Card className="border-zinc-200/80 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Database size={16} className="text-indigo-600" /> Database Browser
          </CardTitle>
          <Select value={table} onValueChange={setTable}>
            <SelectTrigger className="w-56" data-testid="admin-table-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ADMIN_TABLES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="relative mt-2">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input placeholder="Search records..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-9" data-testid="admin-search-input" />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="max-h-[500px]">
          {loading ? (
            <div className="p-8 text-center text-sm text-zinc-400">Loading...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-400">No records found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-zinc-50/50 hover:bg-zinc-50/50">
                  {columns.slice(0, 5).map(col => (
                    <TableHead key={col} className="text-zinc-500 font-medium text-xs uppercase tracking-wider whitespace-nowrap">{col}</TableHead>
                  ))}
                  <TableHead className="text-zinc-500 font-medium text-xs uppercase tracking-wider text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map(record => (
                  <TableRow key={record.id} data-testid={`admin-record-${record.id}`}>
                    {columns.slice(0, 5).map(col => (
                      <TableCell key={col} className="text-zinc-700 text-sm max-w-[200px] truncate">
                        {typeof record[col] === 'boolean' ? (record[col] ? 'Yes' : 'No') : String(record[col] ?? '-').slice(0, 50)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(record)} data-testid={`edit-record-btn-${record.id}`}>
                          <Pencil size={13} className="text-zinc-500" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-rose-500" onClick={() => handleDelete(record.id)} data-testid={`delete-record-btn-${record.id}`}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </ScrollArea>
      </CardContent>

      <Dialog open={!!editRecord} onOpenChange={() => setEditRecord(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-lg" style={{ fontFamily: 'Outfit, sans-serif' }}>Edit Record</DialogTitle>
          </DialogHeader>
          {editRecord && (
            <div className="space-y-3">
              {Object.entries(editData).filter(([k]) => !['id', 'created_at', 'password_hash', 'signature_data'].includes(k)).map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-zinc-500 uppercase tracking-wider">{key}</Label>
                  <Input
                    value={typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')}
                    onChange={e => setEditData(prev => ({ ...prev, [key]: e.target.value }))}
                    className="h-9 text-sm"
                    data-testid={`edit-field-${key}`}
                  />
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRecord(null)}>Cancel</Button>
            <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={handleSave} data-testid="save-record-btn">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function AdminPage() {
  const { user } = useAuth();

  if (user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-64" data-testid="admin-access-denied">
        <Card className="border-zinc-200 shadow-sm max-w-sm">
          <CardContent className="p-8 text-center">
            <AlertTriangle size={32} className="mx-auto text-amber-500 mb-3" />
            <h2 className="text-lg font-semibold text-zinc-900 mb-1" style={{ fontFamily: 'Outfit' }}>Access Denied</h2>
            <p className="text-sm text-zinc-500">Admin privileges required. Contact your administrator.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="admin-page">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/10 flex items-center justify-center">
            <Shield size={18} className="text-indigo-600" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Admin Panel</h1>
            <p className="text-sm text-zinc-500">Manage team members and database records</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="bg-zinc-100/80">
          <TabsTrigger value="users" data-testid="admin-users-tab"><Users size={14} className="mr-1.5" />Team</TabsTrigger>
          <TabsTrigger value="database" data-testid="admin-db-tab"><Database size={14} className="mr-1.5" />Database</TabsTrigger>
        </TabsList>
        <TabsContent value="users" className="mt-4"><UserManagement /></TabsContent>
        <TabsContent value="database" className="mt-4"><DatabaseBrowser /></TabsContent>
      </Tabs>
    </div>
  );
}
