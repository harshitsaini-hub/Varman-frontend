/**
 * Varman Local Browser Photo Sandbox (Zero Network Upload)
 *
 * Runs strictly in browser memory via HTML5 <canvas>. Never sends image bytes
 * over HTTP. Computes illustrative Y-channel 8x8 DCT perturbations, optional
 * JPEG round-trip re-encoding, real luminance SSIM/PSNR, and an amplified
 * signed |ΔY| X-Ray heatmap.
 *
 * Note: This is a lightweight educational preview — it does not run the
 * backend YuNet detector or CUDA Paste-Aware F5 PGD engine.
 */

const MAX_WIDTH = 320;
const MAX_HEIGHT = 216;
const MID_FREQ_COORDS = [
  [1, 2],
  [2, 1],
  [2, 2],
  [3, 1],
  [1, 3],
];
const SSIM_C1 = 6.5025; // (0.01 * 255)^2
const SSIM_C2 = 58.5225; // (0.03 * 255)^2

// Precomputed 8x8 DCT-II basis matrix
const DCT_BASIS = Array.from({ length: 8 }, (_, u) => {
  const alpha = u === 0 ? Math.sqrt(1 / 8) : Math.sqrt(2 / 8);
  return Array.from({ length: 8 }, (_, x) => alpha * Math.cos(((2 * x + 1) * u * Math.PI) / 16));
});

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function rgbToYCbCr(r, g, b) {
  return [
    0.299 * r + 0.587 * g + 0.114 * b,
    128 - 0.168736 * r - 0.331264 * g + 0.5 * b,
    128 + 0.5 * r - 0.418688 * g - 0.081312 * b,
  ];
}

function yCbCrToRgb(y, cb, cr) {
  return [
    clampByte(y + 1.402 * (cr - 128)),
    clampByte(y - 0.344136 * (cb - 128) - 0.714136 * (cr - 128)),
    clampByte(y + 1.772 * (cb - 128)),
  ];
}

function forwardDct8x8(block, temp, out) {
  // Rows
  for (let y = 0; y < 8; y += 1) {
    const rowOff = y * 8;
    for (let u = 0; u < 8; u += 1) {
      let sum = 0;
      const basis = DCT_BASIS[u];
      for (let x = 0; x < 8; x += 1) {
        sum += block[rowOff + x] * basis[x];
      }
      temp[rowOff + u] = sum;
    }
  }
  // Columns
  for (let u = 0; u < 8; u += 1) {
    for (let v = 0; v < 8; v += 1) {
      let sum = 0;
      const basis = DCT_BASIS[v];
      for (let y = 0; y < 8; y += 1) {
        sum += temp[y * 8 + u] * basis[y];
      }
      out[v * 8 + u] = sum;
    }
  }
}

function inverseDct8x8(coeffs, temp, out) {
  // Columns
  for (let u = 0; u < 8; u += 1) {
    for (let y = 0; y < 8; y += 1) {
      let sum = 0;
      for (let v = 0; v < 8; v += 1) {
        sum += coeffs[v * 8 + u] * DCT_BASIS[v][y];
      }
      temp[y * 8 + u] = sum;
    }
  }
  // Rows
  for (let y = 0; y < 8; y += 1) {
    const rowOff = y * 8;
    for (let x = 0; x < 8; x += 1) {
      let sum = 0;
      for (let u = 0; u < 8; u += 1) {
        sum += temp[rowOff + u] * DCT_BASIS[u][x];
      }
      out[rowOff + x] = sum;
    }
  }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image in browser.'));
    img.src = src;
  });
}

/**
 * Generates a self-contained stylized studio portrait data URL using HTML5
 * Canvas drawing primitives (no external assets, zero network traffic).
 */
export function generateSamplePortraitDataUrl() {
  const w = MAX_WIDTH;
  const h = MAX_HEIGHT;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Studio backdrop gradient
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 18, w * 0.5, h * 0.5, w * 0.68);
  bg.addColorStop(0, '#1e293b');
  bg.addColorStop(0.65, '#0f172a');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle rim-light halo behind shoulders
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.48, 120);
  halo.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Shoulders & jacket silhouette
  const coat = ctx.createLinearGradient(w * 0.25, h * 0.72, w * 0.75, h);
  coat.addColorStop(0, '#334155');
  coat.addColorStop(1, '#0f172a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 1.04, 96, 56, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Collar shirt highlight
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.78);
  ctx.lineTo(w * 0.5, h * 0.92);
  ctx.lineTo(w * 0.58, h * 0.78);
  ctx.closePath();
  ctx.fill();

  // Neck
  const neck = ctx.createLinearGradient(w * 0.44, h * 0.64, w * 0.56, h * 0.8);
  neck.addColorStop(0, '#c89b7b');
  neck.addColorStop(1, '#b58464');
  ctx.fillStyle = neck;
  ctx.fillRect(w * 0.445, h * 0.64, w * 0.11, h * 0.18);

  // Hair back
  ctx.fillStyle = '#1e1b2e';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.41, 56, 65, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = '#c89b7b';
  ctx.beginPath();
  ctx.ellipse(w * 0.34, h * 0.47, 8, 13, -0.15, 0, Math.PI * 2);
  ctx.ellipse(w * 0.66, h * 0.47, 8, 13, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Face oval with soft studio key lighting
  const skin = ctx.createRadialGradient(w * 0.46, h * 0.39, 10, w * 0.5, h * 0.47, 66);
  skin.addColorStop(0, '#e8be9e');
  skin.addColorStop(0.65, '#d3a380');
  skin.addColorStop(1, '#b5805d');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.45, 48, 59, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair crown sweep
  ctx.fillStyle = '#1e1b2e';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.4);
  ctx.quadraticCurveTo(w * 0.36, h * 0.16, w * 0.53, h * 0.17);
  ctx.quadraticCurveTo(w * 0.68, h * 0.2, w * 0.66, h * 0.41);
  ctx.quadraticCurveTo(w * 0.56, h * 0.26, w * 0.44, h * 0.28);
  ctx.quadraticCurveTo(w * 0.38, h * 0.31, w * 0.34, h * 0.4);
  ctx.closePath();
  ctx.fill();

  // Subtle cheekbone texture stripes (realistic mid-frequency content for DCT preview)
  ctx.fillStyle = 'rgba(180, 110, 82, 0.12)';
  ctx.beginPath();
  ctx.ellipse(w * 0.4, h * 0.5, 13, 7, 0.1, 0, Math.PI * 2);
  ctx.ellipse(w * 0.6, h * 0.5, 13, 7, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = '#2c2330';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.38, h * 0.39);
  ctx.quadraticCurveTo(w * 0.425, h * 0.365, w * 0.465, h * 0.385);
  ctx.moveTo(w * 0.535, h * 0.385);
  ctx.quadraticCurveTo(w * 0.575, h * 0.365, w * 0.62, h * 0.39);
  ctx.stroke();

  // Eyes (sclera, iris, pupil, specular catchlight)
  const drawEye = (cx, cy) => {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 10, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 1.5, cy - 1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(w * 0.425, h * 0.432);
  drawEye(w * 0.575, h * 0.432);

  // Nose bridge & tip shadow
  ctx.strokeStyle = 'rgba(130, 82, 56, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.42);
  ctx.quadraticCurveTo(w * 0.485, h * 0.51, w * 0.478, h * 0.535);
  ctx.quadraticCurveTo(w * 0.5, h * 0.555, w * 0.522, h * 0.535);
  ctx.stroke();

  // Lips
  ctx.fillStyle = '#b46f6a';
  ctx.beginPath();
  ctx.moveTo(w * 0.445, h * 0.61);
  ctx.quadraticCurveTo(w * 0.5, h * 0.635, w * 0.555, h * 0.61);
  ctx.quadraticCurveTo(w * 0.5, h * 0.655, w * 0.445, h * 0.61);
  ctx.fill();

  ctx.strokeStyle = 'rgba(110, 56, 54, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.448, h * 0.61);
  ctx.quadraticCurveTo(w * 0.5, h * 0.624, w * 0.552, h * 0.61);
  ctx.stroke();

  // Subtle corner frame caption
  ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.font = '600 9px monospace';
  ctx.fillText('LOCAL SAMPLE PORTRAIT · NO UPLOAD', 12, h - 10);

  return canvas.toDataURL('image/png');
}

function computeLuminanceMetrics(origY, procY, width, height) {
  const n = width * height;
  let mseSum = 0;
  let maxDelta = 0;

  for (let i = 0; i < n; i += 1) {
    const diff = origY[i] - procY[i];
    const absDiff = diff < 0 ? -diff : diff;
    mseSum += diff * diff;
    if (absDiff > maxDelta) maxDelta = absDiff;
  }

  const mse = mseSum / n;
  const psnr = mse < 1e-6 ? 99.99 : Math.min(99.99, 10 * Math.log10((255 * 255) / mse));

  // Mean 8x8 block luminance SSIM (Wang et al. formulation)
  let ssimSum = 0;
  let blocks = 0;
  for (let by = 0; by < height; by += 8) {
    for (let bx = 0; bx < width; bx += 8) {
      let sumX = 0;
      let sumY = 0;
      for (let y = 0; y < 8; y += 1) {
        const row = (by + y) * width + bx;
        for (let x = 0; x < 8; x += 1) {
          sumX += origY[row + x];
          sumY += procY[row + x];
        }
      }
      const muX = sumX / 64;
      const muY = sumY / 64;

      let varX = 0;
      let varY = 0;
      let cov = 0;
      for (let y = 0; y < 8; y += 1) {
        const row = (by + y) * width + bx;
        for (let x = 0; x < 8; x += 1) {
          const dx = origY[row + x] - muX;
          const dy = procY[row + x] - muY;
          varX += dx * dx;
          varY += dy * dy;
          cov += dx * dy;
        }
      }
      varX /= 63;
      varY /= 63;
      cov /= 63;

      const num = (2 * muX * muY + SSIM_C1) * (2 * cov + SSIM_C2);
      const den = (muX * muX + muY * muY + SSIM_C1) * (varX + varY + SSIM_C2);
      ssimSum += den > 0 ? num / den : 1;
      blocks += 1;
    }
  }

  return {
    ssim: blocks > 0 ? ssimSum / blocks : 1,
    psnr,
    maxDeltaY: Math.round(maxDelta),
  };
}

/**
 * Processes a local image data/object URL strictly inside browser memory.
 * Returns original, protected, and 12x amplified |ΔY| heatmap data URLs
 * plus computed luminance SSIM, PSNR, max |ΔY|, and dimensions.
 */
export async function processLocalSandboxImage(
  sourceUrl,
  { mode = 'fast', dctStrength = 10, jpegQuality = 50 } = {}
) {
  const img = await loadImageElement(sourceUrl);
  const scale = Math.min(1, MAX_WIDTH / img.naturalWidth, MAX_HEIGHT / img.naturalHeight);
  const width = Math.max(64, Math.floor((img.naturalWidth * scale) / 8) * 8);
  const height = Math.max(64, Math.floor((img.naturalHeight * scale) / 8) * 8);

  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  workCtx.drawImage(img, 0, 0, width, height);

  const origDataUrl = workCanvas.toDataURL('image/png');
  const origImageData = workCtx.getImageData(0, 0, width, height);
  const origPixels = origImageData.data;

  const totalPx = width * height;
  const origY = new Float32Array(totalPx);
  const origCb = new Float32Array(totalPx);
  const origCr = new Float32Array(totalPx);

  for (let i = 0; i < totalPx; i += 1) {
    const p = i * 4;
    const [y, cb, cr] = rgbToYCbCr(origPixels[p], origPixels[p + 1], origPixels[p + 2]);
    origY[i] = y;
    origCb[i] = cb;
    origCr[i] = cr;
  }

  // Apply local 8x8 Y-channel mid-frequency DCT perturbation masked near center
  const outImageData = workCtx.createImageData(width, height);
  const outPixels = outImageData.data;
  const block = new Float32Array(64);
  const temp = new Float32Array(64);
  const coeffs = new Float32Array(64);
  const rebuilt = new Float32Array(64);

  const cx = width * 0.5;
  const cy = height * 0.46;
  const rx = width * (mode === 'hard' ? 0.28 : 0.36);
  const ry = height * (mode === 'hard' ? 0.39 : 0.44);
  const amp = mode === 'hard' ? 7.5 : Math.max(0, dctStrength) * 0.65;

  for (let by = 0; by < height; by += 8) {
    for (let bx = 0; bx < width; bx += 8) {
      const mx = bx + 4;
      const my = by + 4;
      const normDist = Math.hypot((mx - cx) / rx, (my - cy) / ry);
      const feather = normDist >= 1.25 ? 0 : normDist <= 0.72 ? 1 : (1.25 - normDist) / 0.53;

      for (let y = 0; y < 8; y += 1) {
        const row = (by + y) * width + bx;
        for (let x = 0; x < 8; x += 1) {
          block[y * 8 + x] = origY[row + x] - 128;
        }
      }

      if (feather > 0 && amp > 0) {
        forwardDct8x8(block, temp, coeffs);
        for (const [u, v] of MID_FREQ_COORDS) {
          const sign = (bx / 8 + by / 8 + u + v) % 2 === 0 ? 1 : -1;
          coeffs[v * 8 + u] += sign * amp * feather;
        }
        inverseDct8x8(coeffs, temp, rebuilt);
        for (let y = 0; y < 8; y += 1) {
          const row = (by + y) * width + bx;
          for (let x = 0; x < 8; x += 1) {
            const idx = row + x;
            const yVal = Math.max(0, Math.min(255, rebuilt[y * 8 + x] + 128));
            const [r, g, b] = yCbCrToRgb(yVal, origCb[idx], origCr[idx]);
            const p = idx * 4;
            outPixels[p] = r;
            outPixels[p + 1] = g;
            outPixels[p + 2] = b;
            outPixels[p + 3] = 255;
          }
        }
      } else {
        for (let y = 0; y < 8; y += 1) {
          const row = (by + y) * width + bx;
          for (let x = 0; x < 8; x += 1) {
            const idx = row + x;
            const p = idx * 4;
            outPixels[p] = origPixels[p];
            outPixels[p + 1] = origPixels[p + 1];
            outPixels[p + 2] = origPixels[p + 2];
            outPixels[p + 3] = 255;
          }
        }
      }
    }
  }

  workCtx.putImageData(outImageData, 0, 0);

  let protectedDataUrl;
  let finalPixels;
  if (mode === 'hard') {
    const jpegUrl = workCanvas.toDataURL('image/jpeg', Math.max(0.5, Math.min(0.95, jpegQuality / 100)));
    const reImg = await loadImageElement(jpegUrl);
    workCtx.clearRect(0, 0, width, height);
    workCtx.drawImage(reImg, 0, 0, width, height);
    finalPixels = workCtx.getImageData(0, 0, width, height).data;
    protectedDataUrl = jpegUrl;
  } else {
    finalPixels = outPixels;
    protectedDataUrl = workCanvas.toDataURL('image/png');
  }

  const procY = new Float32Array(totalPx);
  const heatCanvas = document.createElement('canvas');
  heatCanvas.width = width;
  heatCanvas.height = height;
  const heatCtx = heatCanvas.getContext('2d');
  const heatData = heatCtx.createImageData(width, height);
  const heatPixels = heatData.data;

  for (let i = 0; i < totalPx; i += 1) {
    const p = i * 4;
    const yNow = 0.299 * finalPixels[p] + 0.587 * finalPixels[p + 1] + 0.114 * finalPixels[p + 2];
    procY[i] = yNow;
    const diff = yNow - origY[i];
    const mag = Math.min(1, (Math.abs(diff) * 14) / 255);
    if (diff >= 0) {
      heatPixels[p] = clampByte(2 + mag * 14);
      heatPixels[p + 1] = clampByte(6 + mag * 195);
      heatPixels[p + 2] = clampByte(23 + mag * 112);
    } else {
      heatPixels[p] = clampByte(2 + mag * 242);
      heatPixels[p + 1] = clampByte(6 + mag * 62);
      heatPixels[p + 2] = clampByte(23 + mag * 72);
    }
    heatPixels[p + 3] = 255;
  }
  heatCtx.putImageData(heatData, 0, 0);

  const metrics = computeLuminanceMetrics(origY, procY, width, height);

  return {
    width,
    height,
    originalUrl: origDataUrl,
    protectedUrl: protectedDataUrl,
    heatmapUrl: heatCanvas.toDataURL('image/png'),
    ssim: metrics.ssim.toFixed(3),
    psnr: metrics.psnr.toFixed(2),
    maxDeltaY: metrics.maxDeltaY,
    formatLabel: mode === 'hard' ? `JPEG Q${jpegQuality}` : 'PNG (8×8 Y-DCT)',
  };
}
