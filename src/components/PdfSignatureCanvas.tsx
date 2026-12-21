'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Move } from 'lucide-react';
import type { SignatureBoxWeb } from '@/types/signer';

interface PdfSignatureCanvasProps {
  pdfBase64: string;
  pageNumber: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onTotalPagesLoaded: (total: number) => void;
  signatureBox: SignatureBoxWeb;
  onSignatureBoxChange: (box: SignatureBoxWeb) => void;
  stampPreviewUrl: string;
  fontSize: number;
  reason: string;
  location: string;
  onMetricsChange: (metrics: {
    renderedWidth: number;
    renderedHeight: number;
    pdfWidthPt: number;
    pdfHeightPt: number;
  }) => void;
}

export default function PdfSignatureCanvas({
  pdfBase64,
  pageNumber,
  totalPages,
  onPageChange,
  onTotalPagesLoaded,
  signatureBox,
  onSignatureBoxChange,
  stampPreviewUrl,
  fontSize,
  reason,
  location,
  onMetricsChange,
}: PdfSignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [pdfScale, setPdfScale] = useState(1.3);
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);

  // Renderizar la página actual del PDF
  useEffect(() => {
    let cancelled = false;

    async function renderPdf() {
      if (!pdfBase64 || !canvasRef.current) return;
      setLoading(true);

      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const binary = atob(pdfBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        if (cancelled) return;

        onTotalPagesLoaded(pdf.numPages);

        const safePage = Math.min(Math.max(1, pageNumber), pdf.numPages);
        const page = await pdf.getPage(safePage);

        const unscaledViewport = page.getViewport({ scale: 1 });
        const scale = 1.3;
        setPdfScale(scale);
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        setCanvasSize({ width: viewport.width, height: viewport.height });
        onMetricsChange({
          renderedWidth: viewport.width,
          renderedHeight: viewport.height,
          pdfWidthPt: unscaledViewport.width,
          pdfHeightPt: unscaledViewport.height,
        });

        await page.render({
          canvasContext: context,
          viewport,
          canvas,
        }).promise;
      } catch (err) {
        console.error('Error renderizando PDF:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [pdfBase64, pageNumber]);

  // Misma lógica matemática que PadesPdfSignerService.cs
  const safeFontSize = fontSize > 0 ? Math.min(Math.max(fontSize, 4), 14) : 6.5;
  const stampColWidth = signatureBox.width * 0.4;
  const textScale = Math.max(1.0, safeFontSize / 6.5);
  const textColWidth = (signatureBox.width - stampColWidth) * textScale;
  const previewWidth = stampColWidth + textColWidth;
  const previewHeight = signatureBox.height * textScale;

  // Escalamos el fontSize a los píxeles del canvas
  const previewFontPx = safeFontSize * (pdfScale * 0.78);

  // Manejo de Drag & Drop del recuadro de firma
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    dragOffset.current = {
      x: e.clientX - rect.left - signatureBox.x,
      y: e.clientY - rect.top - signatureBox.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let newX = e.clientX - rect.left - dragOffset.current.x;
    let newY = e.clientY - rect.top - dragOffset.current.y;

    newX = Math.max(0, Math.min(newX, canvasSize.width - previewWidth));
    newY = Math.max(0, Math.min(newY, canvasSize.height - previewHeight));

    onSignatureBoxChange({
      ...signatureBox,
      page: pageNumber,
      x: Math.round(newX),
      y: Math.round(newY),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* Barra de navegación de páginas */}
      <div className="flex items-center gap-4 bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-sm text-slate-200">
        <button
          onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
          disabled={pageNumber <= 1}
          className="p-1 rounded hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span>
          Página <strong>{pageNumber}</strong> de <strong>{totalPages || 1}</strong>
        </span>
        <button
          onClick={() => onPageChange(Math.min(totalPages || 1, pageNumber + 1))}
          disabled={pageNumber >= totalPages}
          className="p-1 rounded hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Contenedor del PDF + recuadro arrastrable */}
      <div className="relative overflow-auto max-w-full bg-slate-950/80 p-4 rounded-xl border border-slate-800 shadow-xl">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/70 text-sm text-slate-300">
            Renderizando página...
          </div>
        )}

        <div
          ref={containerRef}
          className="relative select-none"
          style={{ width: canvasSize.width || 'auto', height: canvasSize.height || 'auto' }}
        >
          <canvas ref={canvasRef} className="block rounded shadow-md bg-white" />

          {canvasSize.width > 0 && (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                left: signatureBox.x,
                top: signatureBox.y,
                width: previewWidth,
                height: previewHeight,
              }}
              className={`absolute z-10 flex items-center rounded border-2 border-dashed bg-white/95 text-slate-900 shadow-lg cursor-grab active:cursor-grabbing ${
                isDragging ? 'border-emerald-500 ring-2 ring-emerald-400/50' : 'border-cyan-600'
              }`}
            >
              {/* Indicador de arrastre */}
              <div className="absolute -top-3 -right-3 bg-cyan-700 text-white rounded-full p-1 shadow">
                <Move className="w-3 h-3" />
              </div>

              {/* Columna fija del sello (40% del ancho base, NO crece con la letra) */}
              <div
                style={{ width: stampColWidth, height: signatureBox.height }}
                className="shrink-0 flex items-center justify-center p-1"
              >
                {stampPreviewUrl ? (
                  <img
                    src={stampPreviewUrl}
                    alt="Sello Hyperion"
                    className="max-w-full max-h-full object-contain"
                    draggable={false}
                  />
                ) : (
                  <span className="text-[8px] text-slate-400">Sello</span>
                )}
              </div>

              {/* Vista previa exacta del texto de firma digital */}
              <div
                style={{
                  width: textColWidth,
                  fontSize: `${previewFontPx}px`,
                  lineHeight: 1.2,
                }}
                className="flex flex-col justify-center overflow-hidden pr-1 pl-1 text-slate-900 font-sans"
              >
                <span>Firmado digitalmente por:</span>
                <span>NOMBRE APELLIDO FIR 12345678 hard</span>
                <span>Motivo: {reason || 'Soy el autor del documento'}</span>
                <span>Fecha: {new Date().toLocaleDateString('es-PE')} 16:30:00-0500</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}