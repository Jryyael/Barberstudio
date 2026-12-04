export interface ParsedInstagram {
  handle: string;
  url: string;
  storedValue: string;
  isUrl: boolean;
}

/**
 * Parsea de forma híbrida un campo de Instagram opcional:
 * - Si el usuario escribe "@usuario" o "usuario", lo normaliza a "@usuario" y construye "https://instagram.com/usuario".
 * - Si pega una URL completa ("https://www.instagram.com/..."), extrae "@usuario" para mostrarlo bonito y conserva la URL intacta.
 * - Si queda vacío, retorna valores vacíos sin forzar contenido.
 */
export function parseInstagramInput(raw?: string | null): ParsedInstagram {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { handle: '', url: '', storedValue: '', isUrl: false };
  }

  const looksLikeUrl = /^(https?:\/\/)?(www\.)?instagram\.com\//i.test(trimmed);
  if (looksLikeUrl) {
    const fullUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const match = fullUrl.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
    const extracted = match?.[1] && !['p', 'reel', 'stories', 'explore'].includes(match[1].toLowerCase())
      ? match[1]
      : '';
    return {
      handle: extracted ? `@${extracted}` : 'Instagram',
      url: fullUrl,
      storedValue: fullUrl,
      isUrl: true,
    };
  }

  const cleanUsername = trimmed.replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '');
  if (!cleanUsername) {
    return { handle: '', url: '', storedValue: '', isUrl: false };
  }

  const handle = `@${cleanUsername}`;
  return {
    handle,
    url: `https://instagram.com/${cleanUsername}`,
    storedValue: handle,
    isUrl: false,
  };
}
