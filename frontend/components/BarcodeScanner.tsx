'use client';

import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScanBarcode } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (value: string) => void;
  title?: string;
  className?: string;
}

const VIDEO_CONSTRAINTS: MediaStreamConstraints = {
  video: {
    facingMode: { ideal: 'environment' },
    advanced: [{ focusMode: 'continuous' }] as any,
  },
};

const BARCODE_FORMATS = [
  'code_128', 'ean_13', 'ean_8', 'upc_a', 'upc_e',
  'code_39', 'code_93', 'itf', 'qr_code', 'data_matrix', 'pdf417', 'aztec',
];

// ต้องอ่านค่าเดิมซ้ำกี่ครั้งจึงยืนยัน
const CONFIRM_THRESHOLD = 3;

export function BarcodeScanner({ onScan, title = 'สแกน Barcode', className }: BarcodeScannerProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  const [count, setCount] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const handleClose = () => {
    stopRef.current?.();
    stopRef.current = null;
    setError('');
    setPreview('');
    setCount(0);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    setError('');
    setPreview('');
    setCount(0);

    let cancelled = false;
    let rafId: number | null = null;
    let lastValue = '';
    let confirmCount = 0;

    // Strip AIM symbology identifier prefix (e.g. ]C1, ]E0, ]Q0)
    function normalizeBarcode(value: string) {
      return value.replace(/^\][A-Za-z]\d/, '');
    }

    function handleDetected(rawValue: string) {
      const value = normalizeBarcode(rawValue);
      if (value === lastValue) {
        confirmCount++;
        setCount(confirmCount);
        if (confirmCount >= CONFIRM_THRESHOLD && !cancelled) {
          cancelled = true;
          stopRef.current?.();
          onScan(value);
          setOpen(false);
        }
      } else {
        lastValue = value;
        confirmCount = 1;
        setCount(1);
        setPreview(value);
      }
    }

    async function startNative() {
      const stream = await navigator.mediaDevices.getUserMedia(VIDEO_CONSTRAINTS);
      if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }

      videoRef.current!.srcObject = stream;
      await videoRef.current!.play();

      const detector = new (window as any).BarcodeDetector({ formats: BARCODE_FORMATS });

      const tick = async () => {
        if (cancelled || !videoRef.current) return;
        try {
          const results = await detector.detect(videoRef.current);
          if (results.length > 0) handleDetected(results[0].rawValue);
        } catch {}
        if (!cancelled) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      stopRef.current = () => {
        if (rafId) cancelAnimationFrame(rafId);
        stream.getTracks().forEach(t => t.stop());
      };
    }

    async function startZxing() {
      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      if (cancelled || !videoRef.current) return;

      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromConstraints(
        VIDEO_CONSTRAINTS,
        videoRef.current,
        (result, err) => {
          if (result && !cancelled) handleDetected(result.getText());
          if (
            err &&
            err.name !== 'NotFoundException' &&
            !err.message?.includes('setPhotoOptions') &&
            !cancelled
          ) {
            setError(err.message || 'เกิดข้อผิดพลาด');
          }
        }
      );
      stopRef.current = () => controls.stop();
    }

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError('กล้องไม่พร้อมใช้งาน — ต้องเปิดผ่าน HTTPS หรือ localhost เท่านั้น');
          return;
        }
        if ('BarcodeDetector' in window) {
          await startNative();
        } else {
          await startZxing();
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'ไม่สามารถเข้าถึงกล้องได้');
      }
    })();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      stopRef.current?.();
      stopRef.current = null;
    };
  }, [open]);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        title={title}
        className={className}
        onClick={() => setOpen(true)}
      >
        <ScanBarcode className="w-4 h-4" />
      </Button>

      <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanBarcode className="w-5 h-5" />
              {title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: '4/3' }}>
              <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="border-2 border-yellow-400 rounded w-56 h-28 opacity-80" />
              </div>
              {preview && (
                <div className="absolute bottom-2 left-0 right-0 flex justify-center pointer-events-none">
                  <div className="bg-black/70 text-white text-xs font-mono px-3 py-1 rounded-full">
                    {preview}
                  </div>
                </div>
              )}
            </div>

            {error ? (
              <p className="text-sm text-center text-red-500">{error}</p>
            ) : preview ? (
              <div className="flex items-center justify-between px-1">
                <p className="text-sm text-slate-600 font-mono">{preview}</p>
                <div className="flex gap-1">
                  {Array.from({ length: CONFIRM_THRESHOLD }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-2 h-2 rounded-full transition-colors ${i < count ? 'bg-green-500' : 'bg-slate-200'}`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-center text-slate-500">วางบาร์โค้ดไว้ในกรอบสี่เหลี่ยม</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
