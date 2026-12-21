'use client';

import React from 'react';
import {
  FileUp,
  Download,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import {
  SIGNATURE_REASONS,
  SIGNATURE_SIZES,
  type SignatureSizeKey,
  type SignerDocument,
} from '@/types/signer';

interface SignerSidebarProps {
  documentItem: SignerDocument | null;
  stampPreviewUrl: string;
  selectedSize: SignatureSizeKey;
  fontSize: number;
  reason: string;
  location: string;
  isSigning: boolean;
  statusMsg: string;
  errorMsg: string;
  signedPdfBase64: string | null;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCustomStamp: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSizeChange: (size: SignatureSizeKey) => void;
  onFontSizeChange: (value: number) => void;
  onReasonChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSign: () => void;
  onDownloadSigned: () => void;
}

export default function SignerSidebar({
  documentItem,
  stampPreviewUrl,
  selectedSize,
  fontSize,
  reason,
  location,
  isSigning,
  statusMsg,
  errorMsg,
  signedPdfBase64,
  onFileUpload,
  onCustomStamp,
  onSizeChange,
  onFontSizeChange,
  onReasonChange,
  onLocationChange,
  onSign,
  onDownloadSigned,
}: SignerSidebarProps) {
  return (
    <aside className="lg:col-span-4 space-y-5">
      {/* 1. Carga del PDF */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <FileUp className="w-4 h-4 text-cyan-400" />
          1. Cargar documento PDF
        </h2>
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-lg p-5 cursor-pointer transition">
          <span className="text-sm font-medium text-slate-200 text-center break-all">
            {documentItem ? documentItem.fileName : 'Haz clic para seleccionar un PDF'}
          </span>
          <span className="text-xs text-slate-500 mt-1">
            {documentItem
              ? `${(documentItem.sizeBytes / 1024).toFixed(1)} KB`
              : 'Formato PDF estándar'}
          </span>
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={onFileUpload}
          />
        </label>
      </div>

      {/* 2. Sello 96x96, tamaño y metadatos */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-cyan-400" />
          2. Sello (96×96) y metadatos
        </h2>

        <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800 p-3 rounded-lg">
          <img
            src={stampPreviewUrl}
            alt="Sello"
            className="w-12 h-12 object-contain bg-white rounded p-1"
          />
          <div className="flex-1 text-xs">
            <p className="font-medium text-slate-200">Sello activo</p>
            <label className="text-cyan-400 hover:underline cursor-pointer">
              Cambiar imagen PNG (96×96)
              <input
                type="file"
                accept="image/png, image/jpeg"
                className="hidden"
                onChange={onCustomStamp}
              />
            </label>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Tamaño de la firma
              </label>
              <select
                value={selectedSize}
                onChange={(e) => onSizeChange(e.target.value as SignatureSizeKey)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {(Object.keys(SIGNATURE_SIZES) as SignatureSizeKey[]).map((key) => (
                  <option key={key} value={key}>
                    {SIGNATURE_SIZES[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Tamaño de letra (pt)
              </label>
              <input
                type="number"
                min={4}
                max={14}
                step={0.5}
                value={fontSize}
                onChange={(e) => onFontSizeChange(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Motivo de firma
            </label>
            <select
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              {SIGNATURE_REASONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Ubicación
            </label>
            <input
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* 3. Acciones y estado */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        {errorMsg && (
          <div className="flex items-start gap-2 rounded-lg border border-red-800 bg-red-950/60 p-3 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-800 bg-emerald-950/60 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        <button
          onClick={onSign}
          disabled={!documentItem || isSigning}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 py-3 text-sm font-semibold cursor-pointer transition"
        >
          <ShieldCheck className="w-4 h-4" />
          {isSigning ? 'Esperando PIN en DNIe...' : 'Firmar documento con DNIe'}
        </button>

        {signedPdfBase64 && (
          <button
            onClick={onDownloadSigned}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 py-2.5 text-sm font-semibold cursor-pointer transition"
          >
            <Download className="w-4 h-4" />
            Descargar PDF Firmado
          </button>
        )}
      </div>
    </aside>
  );
}