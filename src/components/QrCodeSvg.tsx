import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * Codificador QR Byte-Mode (ECC Nivel L, Versión automática 2-5) en TypeScript puro.
 * Genera un código QR estándar escaneable sin dependencias externas ni llamadas de red.
 */
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const res = [...data, ...new Array<number>(ecLen).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewords: number;
  alignment: number[];
}

// Versiones 2..6 Nivel L (capacidad hasta 134 bytes, suficiente para cualquier URL /b/slug)
const VERSIONS: VersionSpec[] = [
  { version: 2, size: 25, dataCodewords: 34, ecCodewords: 10, alignment: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecCodewords: 15, alignment: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecCodewords: 20, alignment: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecCodewords: 26, alignment: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecCodewords: 18, alignment: [6, 34] },
];

function buildQrMatrix(text: string): number[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  const spec =
    VERSIONS.find((v) => bytes.length + 2 <= v.dataCodewords) || VERSIONS[VERSIONS.length - 1];
  const cappedBytes = bytes.slice(0, spec.dataCodewords - 2);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Modo Byte
  pushBits(cappedBytes.length, 8);
  for (const b of cappedBytes) pushBits(b, 8);
  pushBits(0, Math.min(4, spec.dataCodewords * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let w = 0;
    for (let j = 0; j < 8; j++) w = (w << 1) | bits[i + j];
    dataWords.push(w);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataWords.length < spec.dataCodewords) {
    dataWords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Para versiones 2..5 hay 1 bloque; versión 6 usa 2 bloques de 68 + 18 ec
  const blocks: { data: number[]; ec: number[] }[] =
    spec.version === 6
      ? [
          {
            data: dataWords.slice(0, 68),
            ec: rsRemainder(dataWords.slice(0, 68), spec.ecCodewords),
          },
          {
            data: dataWords.slice(68),
            ec: rsRemainder(dataWords.slice(68), spec.ecCodewords),
          },
        ]
      : [{ data: dataWords, ec: rsRemainder(dataWords, spec.ecCodewords) }];

  const interleaved: number[] = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxData; i++) {
    for (const b of blocks) if (i < b.data.length) interleaved.push(b.data[i]);
  }
  for (let i = 0; i < spec.ecCodewords; i++) {
    for (const b of blocks) interleaved.push(b.ec[i]);
  }

  const n = spec.size;
  const grid: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(-1));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setModule = (r: number, c: number, val: number, isFunc = true) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = val;
    if (isFunc) reserved[r][c] = true;
  };

  const placeFinder = (row: number, col: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const isDark =
          !inBorder &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setModule(r, c, isDark ? 1 : 0);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns
  const alignPos = spec.alignment;
  for (const r of alignPos) {
    for (const c of alignPos) {
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, dark ? 1 : 0);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0 ? 1 : 0);
    setModule(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Dark module
  setModule(n - 8, 8, 1);

  // Reserve format info
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = true;
    reserved[n - 1 - i][8] = true;
  }

  // Colocar bits en zigzag (máscara 0: (r + c) % 2 === 0)
  const bitStream: number[] = [];
  for (const w of interleaved) {
    for (let b = 7; b >= 0; b--) bitStream.push((w >> b) & 1);
  }

  let bitIdx = 0;
  let up = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
          grid[r][c] = masked;
        }
      }
    }
    up = !up;
  }

  // Format info: ECC Level L (01) + Mask 0 (000) -> 01000 -> BCH + mask 0x5412 = 0x77C4 (111011111000100)
  const formatBits = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = (formatBits >> i) & 1;
    // Vertical + Horizontal
    if (i < 6) setModule(i, 8, bit);
    else if (i < 8) setModule(i + 1, 8, bit);
    else setModule(n - 15 + i, 8, bit);

    if (i < 8) setModule(8, n - 1 - i, bit);
    else if (i < 9) setModule(8, 7, bit);
    else setModule(8, 14 - i, bit);
  }

  return grid;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 164, className = '' }) => {
  const matrix = buildQrMatrix(value);
  const modules = matrix.length;
  const quiet = 2;
  const total = modules + quiet * 2;

  return (
    <svg
      id="barberstudio-qr-svg"
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      className={`rounded-xl bg-[#F5EFE0] p-1.5 border-2 border-[#D4AF37] shadow-gold-sm ${className}`}
      role="img"
      aria-label={`Código QR para ${value}`}
    >
      <rect width={total} height={total} fill="#F5EFE0" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell === 1 ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#09090B"
            />
          ) : null
        )
      )}
    </svg>
  );
};
