/**
 * Validates that an ArrayBuffer starts with the ZIP magic signature (PK\x03\x04)
 * required for valid EPUB archives.
 */
export const isValidEpubBuffer = (buffer) => {
  if (!buffer || buffer.byteLength < 4) return false;
  const bytes = new Uint8Array(buffer, 0, 4);
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
};

/**
 * Validates that an ArrayBuffer starts with the PDF signature (%PDF-).
 */
export const isValidPdfBuffer = (buffer) => {
  if (!buffer || buffer.byteLength < 5) return false;
  const header = new TextDecoder('ascii').decode(new Uint8Array(buffer, 0, 5));
  return header === '%PDF-';
};

const createMeasurer = ({ pageWidth, fontSize, lineHeight, fontFamily, paddingX, paddingY }) => {
  const el = document.createElement('div');
  el.style.position = 'fixed';
  el.style.left = '-99999px';
  el.style.top = '0';
  el.style.visibility = 'hidden';
  el.style.pointerEvents = 'none';
  el.style.boxSizing = 'border-box';
  el.style.width = `${Math.max(180, pageWidth)}px`;
  el.style.padding = `${paddingY}px ${paddingX}px`;
  el.style.fontSize = `${fontSize}px`;
  el.style.lineHeight = String(lineHeight);
  el.style.fontFamily = fontFamily;
  el.style.wordBreak = 'break-word';
  el.style.overflowWrap = 'break-word';
  document.body.appendChild(el);
  return el;
};

const splitParagraphToFit = (measurer, paragraphText, maxHeight, existingNodesHtml = '') => {
  const words = paragraphText.split(/(\s+)/);
  let low = 1;
  let high = words.length;
  let best = 0;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const slice = words.slice(0, mid).join('').trimEnd();
    measurer.innerHTML = `${existingNodesHtml}<p style="margin:0 0 0.75em 0;text-align:justify;">${escapeHtml(slice)}</p>`;
    if (measurer.scrollHeight <= maxHeight) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  if (best === 0 && !existingNodesHtml) {
    // Ensure at least 1 word fits so pagination always progresses
    best = Math.min(words.length, 2);
  }

  const fitted = words.slice(0, best).join('').trimEnd();
  const remainder = words.slice(best).join('').trimStart();
  return { fitted, remainder };
};

const escapeHtml = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * DOM-measured pagination for TXT books.
 * Preserves paragraphs and line breaks and never drops or clips content.
 */
export const paginateTextContent = ({
  text,
  pageWidth,
  pageHeight,
  fontSize = 16,
  lineHeight = 1.7,
  fontFamily = 'Georgia, Cambria, "Times New Roman", serif',
  paddingX = 28,
  paddingY = 24
}) => {
  if (!text || pageWidth < 120 || pageHeight < 120) {
    return [{ html: '<p>Empty document.</p>' }];
  }

  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawParagraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (rawParagraphs.length === 0) {
    return [{ html: `<p style="margin:0;white-space:pre-wrap;">${escapeHtml(normalized)}</p>` }];
  }

  const measurer = createMeasurer({ pageWidth, fontSize, lineHeight, fontFamily, paddingX, paddingY });
  const pages = [];

  try {
    let idx = 0;
    const queue = [...rawParagraphs];

    while (idx < queue.length) {
      let pageHtml = '';
      // Fast binary-search batch estimation for paragraphs that fit on one page
      let lo = idx;
      let hi = Math.min(queue.length - 1, idx + 35);
      let fitEnd = idx - 1;

      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const testHtml = queue
          .slice(idx, mid + 1)
          .map((p) => `<p style="margin:0 0 0.75em 0;text-align:justify;">${escapeHtml(p)}</p>`)
          .join('');
        measurer.innerHTML = testHtml;
        if (measurer.scrollHeight <= pageHeight) {
          fitEnd = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      if (fitEnd >= idx) {
        pageHtml = queue
          .slice(idx, fitEnd + 1)
          .map((p) => `<p style="margin:0 0 0.75em 0;text-align:justify;">${escapeHtml(p)}</p>`)
          .join('');
        idx = fitEnd + 1;
      }

      // Check if part of the next paragraph fits on the remaining space of this page
      if (idx < queue.length) {
        const nextPara = queue[idx];
        const { fitted, remainder } = splitParagraphToFit(measurer, nextPara, pageHeight, pageHtml);
        if (fitted) {
          pageHtml += `<p style="margin:0 0 0.75em 0;text-align:justify;">${escapeHtml(fitted)}</p>`;
          if (remainder) {
            queue[idx] = remainder;
          } else {
            idx++;
          }
        } else if (!pageHtml) {
          // Safety fallback if a single unbreakable token exceeds page height
          pageHtml = `<p style="margin:0 0 0.75em 0;">${escapeHtml(nextPara)}</p>`;
          idx++;
        }
      }

      pages.push({ html: pageHtml });
    }
  } finally {
    document.body.removeChild(measurer);
  }

  return pages.length > 0 ? pages : [{ html: '<p>Empty document.</p>' }];
};

/**
 * DOM-measured pagination for sanitized HTML content.
 * Preserves headings, paragraphs, blockquotes, lists, and generates TOC page numbers.
 */
export const paginateHtmlContent = ({
  html,
  pageWidth,
  pageHeight,
  fontSize = 16,
  lineHeight = 1.7,
  fontFamily = 'Georgia, Cambria, "Times New Roman", serif',
  paddingX = 28,
  paddingY = 24
}) => {
  if (!html || pageWidth < 120 || pageHeight < 120) {
    return { pages: [{ html: html || '<p>No content.</p>' }], toc: [] };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const rawNodes = Array.from(doc.body.children);
  const blockHtmlList = [];
  const blockHeadings = [];

  const collectBlock = (el) => {
    const tag = el.tagName?.toLowerCase() || '';
    if (tag === 'div' || tag === 'section' || tag === 'article') {
      const childEls = Array.from(el.children);
      if (childEls.length > 0) {
        childEls.forEach(collectBlock);
        return;
      }
    }
    const textContent = (el.textContent || '').trim();
    if (!textContent && tag !== 'hr') return;

    const cloned = el.cloneNode(true);
    if (/^h[1-3]$/.test(tag)) {
      blockHeadings.push({ index: blockHtmlList.length, label: textContent.slice(0, 80) });
      cloned.style.margin = '0.4em 0 0.5em 0';
      cloned.style.fontWeight = '700';
      cloned.style.lineHeight = '1.3';
    } else if (tag === 'p') {
      cloned.style.margin = '0 0 0.75em 0';
      cloned.style.textAlign = 'justify';
    }

    blockHtmlList.push({
      html: cloned.outerHTML,
      isTextParagraph: tag === 'p',
      plainText: textContent
    });
  };

  rawNodes.forEach(collectBlock);

  if (blockHtmlList.length === 0) {
    return {
      pages: paginateTextContent({
        text: doc.body.textContent || '',
        pageWidth,
        pageHeight,
        fontSize,
        lineHeight,
        fontFamily,
        paddingX,
        paddingY
      }),
      toc: []
    };
  }

  const measurer = createMeasurer({ pageWidth, fontSize, lineHeight, fontFamily, paddingX, paddingY });
  const pages = [];
  const toc = [];
  const headingByIndex = new Map(blockHeadings.map((h) => [h.index, h.label]));

  try {
    let idx = 0;
    const queue = blockHtmlList.map((b, origIdx) => ({ ...b, origIdx }));

    while (idx < queue.length) {
      let pageHtml = '';
      let lo = idx;
      let hi = Math.min(queue.length - 1, idx + 30);
      let fitEnd = idx - 1;

      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const testHtml = queue.slice(idx, mid + 1).map((b) => b.html).join('');
        measurer.innerHTML = testHtml;
        if (measurer.scrollHeight <= pageHeight) {
          fitEnd = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      if (fitEnd >= idx) {
        for (let k = idx; k <= fitEnd; k++) {
          if (headingByIndex.has(queue[k].origIdx)) {
            toc.push({ label: headingByIndex.get(queue[k].origIdx), page: pages.length + 1 });
          }
        }
        pageHtml = queue.slice(idx, fitEnd + 1).map((b) => b.html).join('');
        idx = fitEnd + 1;
      }

      if (idx < queue.length) {
        const nextBlock = queue[idx];
        if (nextBlock.isTextParagraph) {
          const { fitted, remainder } = splitParagraphToFit(measurer, nextBlock.plainText, pageHeight, pageHtml);
          if (fitted) {
            pageHtml += `<p style="margin:0 0 0.75em 0;text-align:justify;">${escapeHtml(fitted)}</p>`;
            if (remainder) {
              queue[idx] = {
                ...nextBlock,
                plainText: remainder,
                html: `<p style="margin:0 0 0.75em 0;text-align:justify;">${escapeHtml(remainder)}</p>`
              };
            } else {
              idx++;
            }
          } else if (!pageHtml) {
            pageHtml = nextBlock.html;
            idx++;
          }
        } else if (!pageHtml) {
          if (headingByIndex.has(nextBlock.origIdx)) {
            toc.push({ label: headingByIndex.get(nextBlock.origIdx), page: pages.length + 1 });
          }
          pageHtml = nextBlock.html;
          idx++;
        }
      }

      pages.push({ html: pageHtml });
    }
  } finally {
    document.body.removeChild(measurer);
  }

  return { pages: pages.length > 0 ? pages : [{ html: '<p>Empty content.</p>' }], toc };
};

const FULL_PDF_BOUNDS = Object.freeze({
  leftFrac: 0,
  topFrac: 0,
  rightFrac: 1,
  bottomFrac: 1
});

/**
 * Inspects a rendered PDF.js page on a lightweight offscreen probe canvas to detect
 * excessive uniform margins (white or cream/off-white paper), returning normalized
 * content bounds [0..1] with safe padding so text, art, and page numbers are never clipped.
 */
export const detectPdfContentBounds = async (page) => {
  try {
    const baseVp = page.getViewport({ scale: 1 });
    const maxDim = Math.max(baseVp.width, baseVp.height, 1);
    const probeScale = Math.min(0.6, Math.max(0.25, 320 / maxDim));
    const probeVp = page.getViewport({ scale: probeScale });
    const w = Math.max(24, Math.floor(probeVp.width));
    const h = Math.max(24, Math.floor(probeVp.height));

    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = w;
    probeCanvas.height = h;
    const ctx = probeCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return FULL_PDF_BOUNDS;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const task = page.render({ canvasContext: ctx, viewport: probeVp, background: '#FFFFFF' });
    await task.promise;

    const { data } = ctx.getImageData(0, 0, w, h);

    const insetX = Math.max(2, Math.min(8, Math.round(w * 0.025)));
    const insetY = Math.max(2, Math.min(8, Math.round(h * 0.025)));
    const cornerCoords = [
      [insetX, insetY],
      [w - 1 - insetX, insetY],
      [insetX, h - 1 - insetY],
      [w - 1 - insetX, h - 1 - insetY]
    ];

    const cornerSamples = cornerCoords
      .map(([cx, cy]) => {
        const idx = (cy * w + cx) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        return { r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b };
      })
      .sort((a, b) => b.lum - a.lum);

    const bg = cornerSamples[1] || cornerSamples[0];
    // Dark/full-bleed illustrations across corners should remain uncropped
    if (!bg || bg.lum < 175) return FULL_PDF_BOUNDS;

    const edgeSkipX = Math.max(2, Math.round(w * 0.01));
    const edgeSkipY = Math.max(2, Math.round(h * 0.01));
    const lumThresh = 24;
    const colorThresh = 52;

    const rowCounts = new Uint16Array(h);
    const colCounts = new Uint16Array(w);

    for (let y = edgeSkipY; y < h - edgeSkipY; y++) {
      const rowOffset = y * w * 4;
      for (let x = edgeSkipX; x < w - edgeSkipX; x++) {
        const i = rowOffset + x * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const diff = Math.abs(r - bg.r) + Math.abs(g - bg.g) + Math.abs(b - bg.b);
        if (bg.lum - lum > lumThresh || diff > colorThresh) {
          rowCounts[y]++;
          colCounts[x]++;
        }
      }
    }

    let minY = -1;
    let maxY = -1;
    for (let y = edgeSkipY; y < h - edgeSkipY; y++) {
      const isRowActive =
        rowCounts[y] >= 2 ||
        (rowCounts[y] === 1 && rowCounts[y - 1] >= 1 && rowCounts[y + 1] >= 1);
      if (isRowActive) {
        if (minY === -1) minY = y;
        maxY = y;
      }
    }

    let minX = -1;
    let maxX = -1;
    for (let x = edgeSkipX; x < w - edgeSkipX; x++) {
      if (colCounts[x] >= 2) {
        if (minX === -1) minX = x;
        maxX = x;
      }
    }

    if (minX === -1 || minY === -1) return FULL_PDF_BOUNDS;

    const rawW = (maxX - minX + 1) / w;
    const rawH = (maxY - minY + 1) / h;

    // Sparse cover/title/dedication pages stay full-frame so typography stays proportionate
    if (rawW < 0.35 || rawH < 0.32) return FULL_PDF_BOUNDS;

    const padX = 0.025;
    const padY = 0.025;
    let leftFrac = Math.max(0, minX / w - padX);
    let rightFrac = Math.min(1, (maxX + 1) / w + padX);
    let topFrac = Math.max(0, minY / h - padY);
    let bottomFrac = Math.min(1, (maxY + 1) / h + padY);

    if (leftFrac < 0.04) leftFrac = 0;
    if (topFrac < 0.04) topFrac = 0;
    if (rightFrac > 0.96) rightFrac = 1;
    if (bottomFrac > 0.96) bottomFrac = 1;

    const trimmedW = rightFrac - leftFrac;
    const trimmedH = bottomFrac - topFrac;
    if (trimmedW > 0.92 && trimmedH > 0.92) return FULL_PDF_BOUNDS;

    return { leftFrac, topFrac, rightFrac, bottomFrac };
  } catch {
    return FULL_PDF_BOUNDS;
  }
};
