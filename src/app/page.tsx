'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import PdfSignatureCanvas from '@/components/PdfSignatureCanvas';
import SignerSidebar from '@/components/SignerSidebar';
import {
  convertWebBoxToPdfPoints,
  fileToBase64,
  loadDefaultStampBase64,
  resizeStampImageTo96x96,
} from '@/lib/pdfCoords';
import {
  checkLocalAgentStatus,
  signDocumentsWithAgent,
} from '@/lib/dnieAgentClient';
import {
  SIGNATURE_REASONS,
  SIGNATURE_SIZES,
  type SignatureBoxWeb,
  type SignatureSizeKey,
  type SignerDocument,
} from '@/types/signer';

export default function HyperionSignerPage() {
  const [agentOnline, setAgentOnline] = useState<boolean | null>(null);
  const [documentItem, setDocumentItem] = useState<SignerDocument | null>(null);
  const [signedPdfBase64, setSignedPdfBase64] = useState<string | null>(null);

  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedSize, setSelectedSize] = useState<SignatureSizeKey>('medium');
  const [fontSize, setFontSize] = useState<number>(6.5);
  const [reason, setReason] = useState<string>(SIGNATURE_REASONS[0]);
  const [location, setLocation] = useState('Ica, Perú');

  // Sello 96x96
  const [stampBase64, setStampBase64] = useState<string>('');
  const [stampPreviewUrl, setStampPreviewUrl] = useState<string>('/images/Logo_Transparente.png');

  // Posición visual inicial del recuadro en el visor
  const [signatureBox, setSignatureBox] = useState<SignatureBoxWeb>({
    page: 1,
    x: 60,
    y: 60,
    width: SIGNATURE_SIZES.medium.width,
    height: SIGNATURE_SIZES.medium.height,
  });

  const [metrics, setMetrics] = useState({
    renderedWidth: 0,
    renderedHeight: 0,
    pdfWidthPt: 595,
    pdfHeightPt: 842,
  });

  const [isSigning, setIsSigning] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const verifyAgent = async () => {
    setAgentOnline(null);
    const ok = await checkLocalAgentStatus();
    setAgentOnline(ok);
  };

  useEffect(() => {
    verifyAgent();
    loadDefaultStampBase64('/images/Logo_Transparente.png')
      .then((b64) => setStampBase64(b64))
      .catch(() => console.warn('No se encontró /images/Logo_Transparente.png'));
  }, []);

  const handleSizeChange = (sizeKey: SignatureSizeKey) => {
    setSelectedSize(sizeKey);
    const preset = SIGNATURE_SIZES[sizeKey];
    setSignatureBox((prev) => ({
      ...prev,
      width: preset.width,
      height: preset.height,
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setErrorMsg('Solo se permiten archivos PDF.');
      return;
    }

    setErrorMsg('');
    setStatusMsg('');
    setSignedPdfBase64(null);

    try {
      const b64 = await fileToBase64(file);
      setDocumentItem({
        id: `DOC-${Date.now()}`,
        fileName: file.name,
        pdfBase64: b64,
        sizeBytes: file.size,
      });
      setPageNumber(1);
    } catch {
      setErrorMsg('Error al cargar el archivo PDF.');
    }
  };

  const handleCustomStamp = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await resizeStampImageTo96x96(file);
      setStampBase64(b64);
      setStampPreviewUrl(`data:image/png;base64,${b64}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo procesar la imagen del sello.');
    }
  };

  const handleSign = async () => {
    if (!documentItem) return;
    setErrorMsg('');
    setStatusMsg('Enviando documento a HyperionDnieAgent. Ingresa tu PIN en la ventana de Windows...');
    setIsSigning(true);

    try {
      const pdfCoords = convertWebBoxToPdfPoints(
        { ...signatureBox, page: pageNumber },
        metrics.renderedWidth || 1,
        metrics.renderedHeight || 1,
        metrics.pdfWidthPt,
        metrics.pdfHeightPt
      );

      const results = await signDocumentsWithAgent([documentItem], {
        ...pdfCoords,
        reason,
        location,
        stampImageBase64: stampBase64 || undefined,
        fontSize,
      });

      const signed = results[0]?.signedPdfBase64;
      if (!signed) throw new Error('El agente no devolvió el PDF firmado.');

      setSignedPdfBase64(signed);
      setStatusMsg('¡Documento firmado correctamente con DNIe 3.0!');
    } catch (err: unknown) {
      setStatusMsg('');
      setErrorMsg(err instanceof Error ? err.message : 'Error inesperado al firmar.');
    } finally {
      setIsSigning(false);
    }
  };

  const handleDownloadSigned = () => {
    if (!signedPdfBase64 || !documentItem) return;
    const link = document.createElement('a');
    link.href = `data:application/pdf;base64,${signedPdfBase64}`;
    link.download = documentItem.fileName.replace(/\.pdf$/i, '_firmado.pdf');
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Cabecera */}
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/images/Logo_Transparente.png"
            alt="Hyperion Digital Security"
            className="w-9 h-9 object-contain"
          />
          <div>
            <h1 className="text-lg font-bold tracking-tight">Hyperion Signer Web</h1>
            <p className="text-xs text-slate-400">
              Firmador digital PAdES con DNIe 3.0 y sello visual 96×96
            </p>
          </div>
        </div>

        <button
          onClick={verifyAgent}
          className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border cursor-pointer ${
            agentOnline
              ? 'border-emerald-700 bg-emerald-950/60 text-emerald-300'
              : agentOnline === false
                ? 'border-red-800 bg-red-950/60 text-red-300'
                : 'border-slate-700 bg-slate-800 text-slate-300'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              agentOnline ? 'bg-emerald-400' : agentOnline === false ? 'bg-red-400' : 'bg-amber-400'
            }`}
          />
          {agentOnline
            ? 'Agente DNIe Conectado'
            : agentOnline === false
              ? 'Agente DNIe Desconectado'
              : 'Verificando agente...'}
          <RefreshCw className="w-3 h-3 ml-1" />
        </button>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
        <SignerSidebar
          documentItem={documentItem}
          stampPreviewUrl={stampPreviewUrl}
          selectedSize={selectedSize}
          fontSize={fontSize}
          reason={reason}
          location={location}
          isSigning={isSigning}
          statusMsg={statusMsg}
          errorMsg={errorMsg}
          signedPdfBase64={signedPdfBase64}
          onFileUpload={handleFileUpload}
          onCustomStamp={handleCustomStamp}
          onSizeChange={handleSizeChange}
          onFontSizeChange={setFontSize}
          onReasonChange={setReason}
          onLocationChange={setLocation}
          onSign={handleSign}
          onDownloadSigned={handleDownloadSigned}
        />

        {/* Visor PDF interactivo */}
        <section className="lg:col-span-8 flex flex-col items-center justify-start">
          {!documentItem ? (
            <div className="w-full h-96 rounded-xl border border-dashed border-slate-800 bg-slate-900/40 flex flex-col items-center justify-center text-slate-500 text-sm">
              Sube un archivo PDF para ubicar la firma y el sello en la página.
            </div>
          ) : (
            <PdfSignatureCanvas
              pdfBase64={documentItem.pdfBase64}
              pageNumber={pageNumber}
              totalPages={totalPages}
              onPageChange={setPageNumber}
              onTotalPagesLoaded={setTotalPages}
              signatureBox={signatureBox}
              onSignatureBoxChange={setSignatureBox}
              stampPreviewUrl={stampPreviewUrl}
              fontSize={fontSize}
              reason={reason}
              location={location}
              onMetricsChange={setMetrics}
            />
          )}
        </section>
      </main>
    </div>
  );
}