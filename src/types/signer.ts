export interface SignatureBoxWeb {
  page: number;
  x: number;      // px desde la izquierda del canvas
  y: number;      // px desde arriba del canvas
  width: number;  // px
  height: number; // px
}

export interface PdfVisualConfig {
  page: number;
  x: number;                // puntos PDF desde la izquierda
  y: number;                // puntos PDF desde abajo
  width: number;            // puntos PDF
  height: number;           // puntos PDF
  reason: string;
  location: string;
  stampImageBase64?: string; // PNG 96x96 en Base64 (sin prefijo data:image/png;base64,)
  fontSize?: number;         // Tamaño de fuente en puntos (4.0 a 10.0)
}

export interface SignerDocument {
  id: string;
  fileName: string;
  pdfBase64: string;
  sizeBytes: number;
}

export const SIGNATURE_REASONS = [
  'Soy el autor del documento',
  'En señal de conformidad',
  'Doy V° B°',
  'Por encargo',
  'Doy fe',
] as const;

export const SIGNATURE_SIZES = {
  small: { label: 'Pequeño (190 × 48)', width: 190, height: 48 },
  medium: { label: 'Mediano / Estándar (230 × 60)', width: 230, height: 60 },
  large: { label: 'Grande / Tipo ReFirma (265 × 76)', width: 265, height: 76 },
} as const;

export type SignatureSizeKey = keyof typeof SIGNATURE_SIZES;