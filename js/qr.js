// Pure-JS ISO/IEC 18004 QR Code Encoder (Byte Mode, ECC Level L, Versions 1-12)
// Zero external dependencies so QR generation works 100% offline in the PWA.

const QR_VERSIONS_L = [
  null,
  { size: 21, total: 26, data: 19, blocks: [[1, 19, 7]], align: [], rem: 0 },
  { size: 25, total: 44, data: 34, blocks: [[1, 34, 10]], align: [6, 18], rem: 7 },
  { size: 29, total: 70, data: 55, blocks: [[1, 55, 15]], align: [6, 22], rem: 7 },
  { size: 33, total: 100, data: 80, blocks: [[1, 80, 20]], align: [6, 26], rem: 7 },
  { size: 37, total: 134, data: 108, blocks: [[1, 108, 26]], align: [6, 30], rem: 7 },
  { size: 41, total: 172, data: 136, blocks: [[2, 68, 18]], align: [6, 34], rem: 7 },
  { size: 45, total: 196, data: 156, blocks: [[2, 78, 20]], align: [6, 22, 38], rem: 0 },
  { size: 49, total: 242, data: 194, blocks: [[2, 97, 24]], align: [6, 24, 42], rem: 0 },
  { size: 53, total: 292, data: 232, blocks: [[2, 116, 30]], align: [6, 26, 46], rem: 0 },
  { size: 57, total: 346, data: 274, blocks: [[2, 68, 18], [2, 69, 18]], align: [6, 28, 50], rem: 0 },
  { size: 61, total: 404, data: 324, blocks: [[4, 81, 20]], align: [6, 30, 54], rem: 0 },
  { size: 65, total: 466, data: 370, blocks: [[2, 92, 24], [2, 93, 24]], align: [6, 32, 58], rem: 0 }
];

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
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, eccLen) {
  const gen = rsGeneratorPoly(eccLen);
  const res = new Uint8Array(data.length + eccLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function bchFormatInfo(mask) {
  // ECC Level L = 01 (bits 4..3), mask = 0..7 (bits 2..0)
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function bchVersionInfo(version) {
  let rem = version << 12;
  const poly = 0b1111100100101;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 12);
  }
  return (version << 12) | rem;
}

function encodeDataBits(bytes, verInfo, version) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  // Mode: Byte (0100)
  pushBits(0b0100, 4);
  // Char count: 8 bits for V1-9, 16 bits for V10+
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = verInfo.data * 8;
  const term = Math.min(4, maxBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let p = 0;
  while (codewords.length < verInfo.data) {
    codewords.push(padBytes[p % 2]);
    p++;
  }
  return codewords;
}

function interleaveBlocks(dataCodewords, verInfo) {
  const dataBlocks = [];
  const eccBlocks = [];
  let offset = 0;
  for (const [count, dLen, eLen] of verInfo.blocks) {
    for (let i = 0; i < count; i++) {
      const block = dataCodewords.slice(offset, offset + dLen);
      offset += dLen;
      dataBlocks.push(block);
      eccBlocks.push(Array.from(rsRemainder(block, eLen)));
    }
  }
  const result = [];
  const maxD = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxD; i++) {
    for (const b of dataBlocks) if (i < b.length) result.push(b[i]);
  }
  const maxE = Math.max(...eccBlocks.map((b) => b.length));
  for (let i = 0; i < maxE; i++) {
    for (const b of eccBlocks) if (i < b.length) result.push(b[i]);
  }
  return result;
}

function buildMatrix(verInfo, version, codewords) {
  const n = verInfo.size;
  const grid = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
  const reserved = Array.from({ length: n }, () => new Uint8Array(n));

  const setModule = (r, c, val, isFunc = true) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = val ? 1 : 0;
    if (isFunc) reserved[r][c] = 1;
  };

  const drawFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inOuter && (
          r === 0 || r === 6 || c === 0 || c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        );
        setModule(rr, cc, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }

  // Dark module
  setModule(n - 8, 8, 1);

  // Alignment patterns (skip only the 3 finder+separator corner regions)
  const centers = verInfo.align;
  for (const r0 of centers) {
    for (const c0 of centers) {
      const inTopLeft = r0 <= 8 && c0 <= 8;
      const inTopRight = r0 <= 8 && c0 >= n - 9;
      const inBottomLeft = r0 >= n - 9 && c0 <= 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setModule(r0 + dr, c0 + dc, dark);
        }
      }
    }
  }

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = 1;
    if (i < 7) reserved[n - 1 - i][8] = 1;
  }

  // Version info for V7+
  if (version >= 7) {
    const vBits = bchVersionInfo(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setModule(a, n - 11 + b, bit);
      setModule(n - 11 + b, a, bit);
    }
  }

  // Place data bits in zig-zag
  const allBits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
  }
  for (let i = 0; i < verInfo.rem; i++) allBits.push(0);

  let bitIdx = 0;
  let dir = -1;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const row = dir === -1 ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[row][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          grid[row][c] = bit;
        }
      }
    }
    dir *= -1;
  }

  // Choose best mask (0..7)
  const maskFns = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;

  for (let m = 0; m < 8; m++) {
    const candidate = grid.map((row) => Int8Array.from(row));
    const fn = maskFns[m];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!reserved[r][c] && fn(r, c)) candidate[r][c] ^= 1;
      }
    }
    applyFormatInfo(candidate, m);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = m;
      bestGrid = candidate;
    }
  }
  return bestGrid;
}

function applyFormatInfo(grid, mask) {
  const n = grid.length;
  const f = bchFormatInfo(mask);
  const coords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i++) {
    const bit = (f >> (14 - i)) & 1;
    grid[coords1[i][0]][coords1[i][1]] = bit;
    if (i < 7) {
      grid[n - 1 - i][8] = bit;
    } else {
      grid[8][n - 15 + i] = bit;
    }
  }
}

function penaltyScore(grid) {
  const n = grid.length;
  let score = 0;
  // Rule 1: 5+ consecutive same color
  for (let r = 0; r < n; r++) {
    let runR = 1, runC = 1;
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === grid[r][c - 1]) runR++;
      else { if (runR >= 5) score += 3 + (runR - 5); runR = 1; }
      if (grid[c][r] === grid[c - 1][r]) runC++;
      else { if (runC >= 5) score += 3 + (runC - 5); runC = 1; }
    }
    if (runR >= 5) score += 3 + (runR - 5);
    if (runC >= 5) score += 3 + (runC - 5);
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c]) dark++;
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  for (; version < QR_VERSIONS_L.length; version++) {
    const headerBits = 4 + (version <= 9 ? 8 : 16);
    const capBytes = Math.floor((QR_VERSIONS_L[version].data * 8 - headerBits) / 8);
    if (bytes.length <= capBytes) break;
  }
  if (version >= QR_VERSIONS_L.length) {
    throw new Error('Payload too large for QR V12');
  }
  const verInfo = QR_VERSIONS_L[version];
  const dataCodewords = encodeDataBits(bytes, verInfo, version);
  const finalCodewords = interleaveBlocks(dataCodewords, verInfo);
  return buildMatrix(verInfo, version, finalCodewords);
}

export function renderQrSvg(text, sizePx = 200) {
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  const quiet = 3;
  const total = n + quiet * 2;
  let paths = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="ECDSA Signed Appointment QR Code"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths}" fill="#0f2428"/></svg>`;
}
