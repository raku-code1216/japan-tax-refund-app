const loadedScripts = new Map();

function loadScriptOnce(src) {
  if (loadedScripts.has(src)) return loadedScripts.get(src);
  const promise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(s);
  });
  loadedScripts.set(src, promise);
  return promise;
}

function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image format'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Resize and compress a receipt photo in the browser so it fits comfortably in localStorage
 * and produces crisp contrast for QR + OCR recognition.
 */
export async function compressReceiptImage(file, maxWidth = 960, quality = 0.72) {
  const img = await fileToImage(file);
  const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const sizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
  return { dataUrl, canvas, width, height, sizeKB };
}

/**
 * Detect a QR code from a canvas using native BarcodeDetector or lazy-loaded jsQR.
 */
export async function detectQrFromCanvas(canvas) {
  try {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const codes = await detector.detect(canvas);
      if (codes && codes.length && codes[0].rawValue) {
        return String(codes[0].rawValue).trim();
      }
    }
  } catch {
    // Fall through to jsQR
  }

  try {
    if (typeof window !== 'undefined' && !window.jsQR) {
      await loadScriptOnce('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
    }
    if (typeof window !== 'undefined' && typeof window.jsQR === 'function') {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const qr = window.jsQR(imgData.data, imgData.width, imgData.height);
      if (qr && qr.data) return String(qr.data).trim();
    }
  } catch {
    // Ignore offline QR library load failures cleanly
  }

  return '';
}

/**
 * Run client-side Japanese + English OCR on a compressed receipt image via lazy-loaded Tesseract.js.
 */
export async function recognizeReceiptOcr(dataUrl, onProgress) {
  if (typeof window !== 'undefined' && !window.Tesseract) {
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
  }
  if (typeof window === 'undefined' || !window.Tesseract) {
    throw new Error('OCR engine unavailable');
  }

  const res = await window.Tesseract.recognize(dataUrl, 'jpn+eng', {
    logger: (m) => {
      if (m && m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });
  return res?.data?.text || '';
}
