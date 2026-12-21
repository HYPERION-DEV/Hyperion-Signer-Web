import type { SignatureBoxWeb } from '@/types/signer';

/**
 * Convierte las coordenadas del navegador (origen arriba-izquierda, en px)
 * a coordenadas reales del estándar PDF (origen abajo-izquierda, en pt).
 */
export function convertWebBoxToPdfPoints(
  box: SignatureBoxWeb,
  renderedWidthPx: number,
  renderedHeightPx: number,
  pdfWidthPt: number,
  pdfHeightPt: number
) {
  const scaleX = pdfWidthPt / renderedWidthPx;
  const scaleY = pdfHeightPt / renderedHeightPx;

  const widthPt = Math.round(box.width * scaleX * 100) / 100;
  const heightPt = Math.round(box.height * scaleY * 100) / 100;
  const xPt = Math.round(box.x * scaleX * 100) / 100;
  // En PDF, Y=0 está en el borde inferior de la hoja
  const yPt = Math.round((pdfHeightPt - (box.y + box.height) * scaleY) * 100) / 100;

  return {
    page: box.page,
    x: Math.max(0, xPt),
    y: Math.max(0, yPt),
    width: widthPt,
    height: heightPt,
  };
}

/**
 * Convierte un File a Base64 puro (sin cabecera data:...)
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Carga el logo público (/images/Logo_Transparente.png) y lo devuelve en Base64 puro (96x96).
 */
export async function loadDefaultStampBase64(path = '/images/Logo_Transparente.png'): Promise<string> {
  const res = await fetch(path);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(new Error('No se pudo cargar el sello por defecto.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Redimensiona cualquier imagen (PNG/JPG) a 96x96 px en formato PNG transparente
 * y devuelve el Base64 puro (sin cabecera data:image/png;base64,).
 */
export function resizeStampImageTo96x96(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const size = 96;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('No se pudo inicializar el lienzo para optimizar el sello.'));
        return;
      }

      // Mantener proporción centrada dentro del cuadrado 96x96 con fondo transparente
      ctx.clearRect(0, 0, size, size);
      const scale = Math.min(size / img.width, size / img.height);
      const drawWidth = img.width * scale;
      const drawHeight = img.height * scale;
      const offsetX = (size - drawWidth) / 2;
      const offsetY = (size - drawHeight) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

      const dataUrl = canvas.toDataURL('image/png');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve(base64);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
    };

    img.src = objectUrl;
  });
}