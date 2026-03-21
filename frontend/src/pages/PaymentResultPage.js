import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import axios from 'axios';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PaymentResultPage({ type }) {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [status, setStatus] = useState(type === 'cancel' ? 'cancelled' : 'checking');
  const [paymentData, setPaymentData] = useState(null);

  useEffect(() => {
    if (type === 'cancel' || !sessionId) return;
    let attempts = 0;
    const maxAttempts = 5;
    const pollInterval = 2000;

    const poll = async () => {
      try {
        const res = await axios.get(`${API_URL}/payments/status/${sessionId}`);
        setPaymentData(res.data);
        if (res.data.payment_status === 'paid') {
          setStatus('success');
          return;
        }
        if (res.data.status === 'expired') {
          setStatus('expired');
          return;
        }
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, pollInterval);
        } else {
          setStatus('timeout');
        }
      } catch {
        setStatus('error');
      }
    };
    poll();
  }, [sessionId, type]);

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4" data-testid="payment-result-page">
      <Card className="w-full max-w-md border-zinc-200 shadow-sm">
        <CardContent className="p-8 text-center space-y-4">
          {status === 'checking' && (
            <>
              <Loader2 size={40} className="animate-spin text-indigo-600 mx-auto" />
              <h2 className="text-xl font-semibold text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Verifying Payment</h2>
              <p className="text-sm text-zinc-500">Please wait while we confirm your payment...</p>
            </>
          )}
          {status === 'success' && (
            <>
              <CheckCircle size={48} className="text-emerald-500 mx-auto" />
              <h2 className="text-xl font-semibold text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Payment Successful</h2>
              <p className="text-sm text-zinc-500">
                {paymentData && `Amount: $${(paymentData.amount_total / 100).toFixed(2)} ${paymentData.currency?.toUpperCase()}`}
              </p>
              <p className="text-sm text-zinc-500">Thank you! Your payment has been processed.</p>
            </>
          )}
          {status === 'cancelled' && (
            <>
              <XCircle size={48} className="text-amber-500 mx-auto" />
              <h2 className="text-xl font-semibold text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>Payment Cancelled</h2>
              <p className="text-sm text-zinc-500">The payment was cancelled. You can try again from the client page.</p>
            </>
          )}
          {(status === 'error' || status === 'timeout' || status === 'expired') && (
            <>
              <XCircle size={48} className="text-rose-500 mx-auto" />
              <h2 className="text-xl font-semibold text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {status === 'expired' ? 'Session Expired' : 'Payment Error'}
              </h2>
              <p className="text-sm text-zinc-500">
                {status === 'timeout' ? 'Verification timed out. Check your email for confirmation.' : 'Something went wrong. Please try again.'}
              </p>
            </>
          )}
          <Button asChild variant="outline" className="mt-4">
            <Link to="/"><ArrowLeft size={14} className="mr-2" />Back to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
