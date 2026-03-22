import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, PenLine, Type, Upload, FileText, CreditCard, Download, X } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ContractSignPage() {
  const { token } = useParams();
  const [contractData, setContractData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signed, setSigned] = useState(false);
  const [signing, setSigning] = useState(false);
  const [sigMethod, setSigMethod] = useState('draw');
  const [typedName, setTypedName] = useState('');
  const [signerName, setSignerName] = useState('');
  const [signerEmail, setSignerEmail] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [uploadedSig, setUploadedSig] = useState(null); // base64 data URL
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const fileInputRef = useRef(null);

  const fetchContract = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/signing/${token}`);
      setContractData(res.data);
      if (res.data.already_signed) setSigned(true);
      if (res.data.client) {
        setSignerName(res.data.client.name || '');
        setSignerEmail(res.data.client.email || '');
      }
    } catch {
      toast.error('Contract not found or invalid link');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchContract(); }, [fetchContract]);

  // Canvas drawing setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    ctx.strokeStyle = '#1e1e2e';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [sigMethod, loading, signed]);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
  };

  const startDraw = (e) => {
    e.preventDefault();
    isDrawingRef.current = true;
    const ctx = canvasRef.current.getContext('2d');
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e) => {
    e.preventDefault();
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDraw = (e) => {
    e.preventDefault();
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, etc.)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setUploadedSig(ev.target.result);
    reader.readAsDataURL(file);
  };

  const clearUpload = () => {
    setUploadedSig(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSign = async () => {
    if (!signerName || !signerEmail) {
      toast.error('Please fill in your name and email');
      return;
    }

    let sigData = '';
    let sigType = sigMethod;

    if (sigMethod === 'draw') {
      sigData = canvasRef.current?.toDataURL('image/png') || '';
      if (!sigData || sigData === 'data:,') {
        toast.error('Please draw your signature');
        return;
      }
    } else if (sigMethod === 'type') {
      if (!typedName.trim()) {
        toast.error('Please type your signature');
        return;
      }
      sigData = typedName;
    } else if (sigMethod === 'upload') {
      if (!uploadedSig) {
        toast.error('Please upload a signature image');
        return;
      }
      sigData = uploadedSig;
    }

    setSigning(true);
    try {
      await axios.post(`${API_URL}/signing/${token}/sign`, {
        signature_type: sigType,
        signature_data: sigData,
        signer_name: signerName,
        signer_email: signerEmail,
      });
      toast.success('Contract signed successfully!');
      setSigned(true);
      fetchContract();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Signing failed');
    } finally {
      setSigning(false);
    }
  };

  const initiatePayment = async () => {
    if (!contractData?.client?.payment_amount) {
      toast.error('No payment amount configured');
      return;
    }
    setPaymentLoading(true);
    try {
      const res = await axios.post(`${API_URL}/payments/checkout`, {
        client_id: contractData.client.id,
        contract_id: contractData.contract.id,
        origin_url: window.location.origin,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` } });
      window.location.href = res.data.url;
    } catch (err) {
      toast.error('Payment initiation failed. Team member login may be required.');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
      <p className="text-sm text-zinc-400">Loading contract...</p>
    </div>
  );

  if (!contractData) return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
      <p className="text-sm text-zinc-500">Contract not found or link is invalid.</p>
    </div>
  );

  const { contract } = contractData;

  return (
    <div className="min-h-screen bg-zinc-50 py-8 px-4" data-testid="contract-sign-page">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
            <FileText size={18} className="text-white" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>ClientFlow</span>
        </div>

        <div className="contract-paper" data-testid="contract-content" dangerouslySetInnerHTML={{ __html: contract.content }} />

        <div className="flex justify-end">
          <Button variant="outline" size="sm" asChild data-testid="download-pdf-btn">
            <a href={`${API_URL}/signing/${token}/pdf`} target="_blank" rel="noopener noreferrer">
              <Download size={14} className="mr-1.5" /> Download PDF
            </a>
          </Button>
        </div>

        {signed ? (
          <Card className="border-emerald-200 bg-emerald-50/50 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <CheckCircle size={28} className="text-emerald-600" />
              <div>
                <h3 className="text-lg font-semibold text-emerald-800" style={{ fontFamily: 'Outfit, sans-serif' }}>Contract Signed</h3>
                <p className="text-sm text-emerald-700">This contract has been signed successfully.</p>
              </div>
            </CardContent>
            {contractData.client?.payment_amount > 0 && (
              <div className="px-6 pb-6">
                <Separator className="mb-4" />
                <Button
                  onClick={initiatePayment}
                  disabled={paymentLoading}
                  className="bg-indigo-600 hover:bg-indigo-700"
                  data-testid="proceed-payment-btn"
                >
                  <CreditCard size={16} className="mr-2" />
                  {paymentLoading ? 'Processing...' : `Proceed to Payment ($${Number(contractData.client.payment_amount).toFixed(2)})`}
                </Button>
              </div>
            )}
          </Card>
        ) : (
          <Card className="border-zinc-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl" style={{ fontFamily: 'Outfit, sans-serif' }}>Sign This Contract</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Your Name *</Label>
                  <Input value={signerName} onChange={e => setSignerName(e.target.value)} placeholder="Full name" data-testid="signer-name-input" />
                </div>
                <div className="space-y-2">
                  <Label>Your Email *</Label>
                  <Input value={signerEmail} onChange={e => setSignerEmail(e.target.value)} type="email" placeholder="email@example.com" data-testid="signer-email-input" />
                </div>
              </div>

              <Separator />

              <Tabs value={sigMethod} onValueChange={v => { setSigMethod(v); }}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="draw" data-testid="draw-tab">
                    <PenLine size={14} className="mr-2" />Draw
                  </TabsTrigger>
                  <TabsTrigger value="type" data-testid="type-tab">
                    <Type size={14} className="mr-2" />Type
                  </TabsTrigger>
                  <TabsTrigger value="upload" data-testid="upload-tab">
                    <Upload size={14} className="mr-2" />Upload
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="draw" className="mt-4 space-y-3">
                  <canvas
                    ref={canvasRef}
                    className="signature-canvas w-full"
                    style={{ height: '160px' }}
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                    data-testid="signature-canvas"
                  />
                  <Button variant="outline" size="sm" onClick={clearCanvas} data-testid="clear-signature-btn">Clear</Button>
                </TabsContent>

                <TabsContent value="type" className="mt-4">
                  <Input
                    value={typedName}
                    onChange={e => setTypedName(e.target.value)}
                    placeholder="Type your full name as signature"
                    className="text-lg"
                    style={{ fontFamily: 'cursive', fontSize: '1.5rem' }}
                    data-testid="typed-signature-input"
                  />
                  {typedName && (
                    <div className="mt-3 p-4 bg-zinc-50 rounded-lg border border-zinc-200 text-center">
                      <span className="text-2xl text-zinc-800" style={{ fontFamily: 'cursive' }}>{typedName}</span>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="upload" className="mt-4 space-y-3">
                  <p className="text-sm text-zinc-500">Upload an image of your handwritten signature (PNG, JPG — max 5MB).</p>

                  {!uploadedSig ? (
                    <label
                      className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-zinc-300 rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100 transition-colors"
                      data-testid="signature-upload-area"
                    >
                      <Upload size={24} className="text-zinc-400 mb-2" />
                      <span className="text-sm text-zinc-500 font-medium">Click to upload signature</span>
                      <span className="text-xs text-zinc-400 mt-1">PNG, JPG, GIF up to 5MB</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileUpload}
                        data-testid="signature-file-input"
                      />
                    </label>
                  ) : (
                    <div className="relative border border-zinc-200 rounded-lg overflow-hidden bg-white p-4">
                      <img
                        src={uploadedSig}
                        alt="Uploaded signature"
                        className="max-h-32 mx-auto object-contain"
                        data-testid="uploaded-signature-preview"
                      />
                      <button
                        onClick={clearUpload}
                        className="absolute top-2 right-2 p-1 rounded-full bg-zinc-100 hover:bg-zinc-200 transition-colors"
                        data-testid="clear-upload-btn"
                      >
                        <X size={14} className="text-zinc-600" />
                      </button>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <Button
                onClick={handleSign}
                disabled={signing}
                className="w-full bg-indigo-600 hover:bg-indigo-700 h-11"
                data-testid="submit-signature-btn"
              >
                {signing ? 'Signing...' : 'Sign Contract'}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
