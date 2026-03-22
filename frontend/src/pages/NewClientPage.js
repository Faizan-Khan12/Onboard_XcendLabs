import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

export default function NewClientPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', company_name: '',
    payment_method: '', payment_amount: '', template_id: '',
  });

  useEffect(() => {
    api.get('/templates').then(res => setTemplates(res.data)).catch(() => {});
  }, []);

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target ? e.target.value : e }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        payment_amount: form.payment_amount ? parseFloat(form.payment_amount) : null,
        onboarding_date: date ? date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        template_id: form.template_id || null,
      };
      const res = await api.post('/clients', payload);
      toast.success('Client created! Contract generated automatically.');
      navigate(`/clients/${res.data.client.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create client');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (d) => {
    if (!d) return null;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <div className="max-w-2xl" data-testid="new-client-page">
      <Button variant="ghost" className="mb-4 text-zinc-600" onClick={() => navigate(-1)} data-testid="back-btn">
        <ArrowLeft size={16} className="mr-2" />Back
      </Button>

      <Card className="border-zinc-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-2xl tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>Add New Client</CardTitle>
          <CardDescription>Fill in client details. A contract will be auto-generated.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Client Name *</Label>
                <Input value={form.name} onChange={set('name')} placeholder="John Doe" required data-testid="client-name-input" />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input value={form.email} onChange={set('email')} type="email" placeholder="john@company.com" required data-testid="client-email-input" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={set('phone')} placeholder="+1 (555) 123-4567" data-testid="client-phone-input" />
              </div>
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input value={form.company_name} onChange={set('company_name')} placeholder="Acme Corp" data-testid="client-company-input" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Onboarding Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal" data-testid="onboarding-date-btn">
                      <CalendarIcon className="mr-2 h-4 w-4 text-zinc-400" />
                      {date ? formatDate(date) : <span className="text-zinc-400">Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={date} onSelect={setDate} data-testid="calendar" />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select value={form.payment_method} onValueChange={(v) => setForm(prev => ({ ...prev, payment_method: v }))}>
                  <SelectTrigger data-testid="payment-method-select">
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit_card">Credit Card</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="paypal">PayPal</SelectItem>
                    <SelectItem value="crypto">Crypto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Payment Amount (USD)</Label>
              <Input
                value={form.payment_amount}
                onChange={set('payment_amount')}
                type="number"
                step="0.01"
                min="0"
                placeholder="1000.00"
                data-testid="payment-amount-input"
              />
            </div>

            {/* Contract Template */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <BookOpen size={14} className="text-indigo-500" />
                Contract Template
              </Label>
              <Select
                value={form.template_id}
                onValueChange={(v) => setForm(prev => ({ ...prev, template_id: v === '__default__' ? '' : v }))}
                data-testid="template-select"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Default template" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__default__">Default template (Service Agreement)</SelectItem>
                  {templates.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {templates.length === 0 && (
                <p className="text-xs text-zinc-400">
                  No custom templates yet.{' '}
                  <a href="/templates" className="text-indigo-500 hover:underline">Create one</a>
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 flex-1" disabled={loading} data-testid="create-client-btn">
                {loading ? 'Creating...' : 'Create Client & Generate Contract'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
