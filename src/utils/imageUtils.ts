export interface CompressedImageResult {
  dataUrl: string;
  blob: Blob;
}

/**
 * Redimensiona y comprime una imagen local (máx. 900px, JPEG 0.78)
 * retornando tanto el DataURL Base64 (para fallback en localStorage) como el Blob JPEG (para Supabase Storage).
 */
export function fileToCompressedImage(
  file: File,
  maxDimension = 900,
  quality = 0.78
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen válido (JPG, PNG o WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Archivo vacío.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('La imagen está dañada o no es compatible.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo inicializar el compresor de imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ dataUrl, blob });
            } else {
              // Fallback por si el navegador no retorna Blob desde canvas
              resolve({ dataUrl, blob: new Blob([file], { type: 'image/jpeg' }) });
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Mantiene compatibilidad directa retornando únicamente el DataURL Base64 comprimido.
 */
export async function fileToCompressedDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.78
): Promise<string> {
  const { dataUrl } = await fileToCompressedImage(file, maxDimension, quality);
  return dataUrl;
}
