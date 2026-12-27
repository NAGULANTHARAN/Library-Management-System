import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import ePub from 'epubjs';
import * as pdfjsLib from 'pdfjs-dist';
import DOMPurify from 'dompurify';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import {
  isValidEpubBuffer,
  isValidPdfBuffer,
  paginateTextContent,
  paginateHtmlContent,
  detectPdfContentBounds
} from '../../utils/readerPagination';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  List,
  Download,
  Trash2,
  Type,
  Columns,
  Square,
  RotateCw,
  ZoomIn,
  ZoomOut,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const THEMES = {
  light: {
    shellBg: '#ECEEE8',
    paperBg: '#FBFBF9',
    text: '#13261F',
    muted: '#5E6E68',
    border: '#DDE4DF',
    toolbarBg: '#FFFFFF',
    label: 'Light'
  },
  sepia: {
    shellBg: '#E6DBC3',
    paperBg: '#F4ECD8',
    text: '#433422',
    muted: '#7A664E',
    border: '#D9C6A0',
    toolbarBg: '#F9F3E3',
    label: 'Sepia'
  },
  dark: {
    shellBg: '#0B100E',
    paperBg: '#131C18',
    text: '#E6ECE9',
    muted: '#95A79F',
    border: '#25362F',
    toolbarBg: '#111916',
    label: 'Dark'
  }
};

const FONT_SIZES = [
  { label: 'S', value: 14 },
  { label: 'N', value: 16 },
  { label: 'M', value: 18 },
  { label: 'L', value: 20 },
  { label: 'XL', value: 22 }
];

const isIllustratedBook = (bookMeta) => {
  if (!bookMeta) return false;
  const hay = `${bookMeta.title || ''} ${bookMeta.categoryName || ''} ${(bookMeta.categories || []).join(' ')}`.toLowerCase();
  return /children|fairy|illustrated|picture book|comic/i.test(hay);
};

export const BookReaderPage = () => {
  const { id } = useParams();
  const baseUrl = api.defaults.baseURL || 'http://localhost:5000/api';

  const [meta, setMeta] = useState(null);
  const [activeFormat, setActiveFormat] = useState('');
  const [failedFormats, setFailedFormats] = useState(() => new Set());
  const [retryNonce, setRetryNonce] = useState(0);
  const [loading, setLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Appearance & layout preferences
  const [theme, setTheme] = useState('light');
  const [brightness, setBrightness] = useState(100);
  const [fontSize, setFontSize] = useState(16);
  const [layoutMode, setLayoutMode] = useState('double'); // 'single' | 'double'
  const [pdfZoom, setPdfZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);

  // Navigation & progress state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [goToInput, setGoToInput] = useState('');
  const [percentage, setPercentage] = useState(0);
  const [currentLocation, setCurrentLocation] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [bookmarks, setBookmarks] = useState([]);
  const [turnDirection, setTurnDirection] = useState(1);

  // Format payloads
  const [tocItems, setTocItems] = useState([]);
  const [rawTxt, setRawTxt] = useState('');
  const [rawHtml, setRawHtml] = useState('');
  const [pdfDoc, setPdfDoc] = useState(null);

  // Stage container measurement via ResizeObserver
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const readerRootRef = useRef(null);
  const stageRef = useRef(null);
  const epubContainerRef = useRef(null);
  const epubBookRef = useRef(null);
  const epubRenditionRef = useRef(null);
  const epubLocationsReadyRef = useRef(false);
  const pdfLeftCanvasRef = useRef(null);
  const pdfRightCanvasRef = useRef(null);
  const pdfPageCacheRef = useRef(new Map());
  const pdfBoundsCacheRef = useRef(new Map());
  const pdfRenderTasksRef = useRef([]);
  const saveTimerRef = useRef(null);
  const initialProgressRef = useRef(null);
  const pointerStartRef = useRef(null);
  const settingsRef = useRef({ theme: 'light', fontSize: 16 });

  useEffect(() => {
    settingsRef.current = { theme, fontSize };
  }, [theme, fontSize]);

  // Lock page-level scrolling while inside the reader
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  // Measure available reading stage dimensions dynamically
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      setStageSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', updateSize);
    };
  }, [loading]);

  // Sync fullscreen state on ESC exit
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const lineHeight = useMemo(() => {
    if (fontSize <= 14) return 1.65;
    if (fontSize <= 16) return 1.72;
    if (fontSize <= 18) return 1.78;
    return 1.82;
  }, [fontSize]);

  const effectiveDouble = layoutMode === 'double' && stageSize.width >= 820;

  const bookDimensions = useMemo(() => {
    const isPdf = activeFormat === 'pdf';
    const isMobile = stageSize.width < 640;
    const availW = Math.max(280, stageSize.width - (isMobile ? (isPdf ? 16 : 12) : (isPdf ? 32 : 36)));
    const availH = Math.max(300, stageSize.height - (isMobile ? (isPdf ? 16 : 12) : (isPdf ? 32 : 24)));
    const frameW = effectiveDouble
      ? Math.min(availW, isPdf ? 1280 : 1140)
      : Math.min(availW, isPdf ? Math.max(760, Math.round(availH * 1.05)) : 680);
    const frameH = availH;
    const singlePageW = effectiveDouble ? Math.floor((frameW - 12) / 2) : frameW;
    return { frameW, frameH, singlePageW };
  }, [stageSize, effectiveDouble, activeFormat]);

  const persistProgress = useCallback(
    (payload) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          await api.put(`/books/${id}/progress`, payload);
        } catch {
          // Guest or non-fatal network save
        }
      }, 700);
    },
    [id]
  );

  // Load book metadata + saved reading progress
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setLoading(true);
      setErrorMsg('');
      setFailedFormats(new Set());
      try {
        const [readRes, progRes] = await Promise.all([
          api.get(`/books/${id}/read`),
          api.get(`/books/${id}/progress`).catch(() => ({ data: { data: null } }))
        ]);

        if (!mounted) return;
        const bookMeta = readRes.data.data;
        setMeta(bookMeta);

        try {
          const prev = JSON.parse(localStorage.getItem('lms_recent_reads') || '[]');
          const next = [bookMeta._id, ...prev.filter((bid) => bid !== bookMeta._id)].slice(0, 8);
          localStorage.setItem('lms_recent_reads', JSON.stringify(next));
        } catch {}

        const saved = progRes.data?.data || null;
        initialProgressRef.current = saved;
        if (saved) {
          if (saved.readerSettings?.theme) setTheme(saved.readerSettings.theme);
          if (saved.readerSettings?.fontSize) {
            const clamped = Math.min(22, Math.max(14, saved.readerSettings.fontSize));
            setFontSize(clamped);
          }
          if (Array.isArray(saved.bookmarks)) setBookmarks(saved.bookmarks);
          if (saved.percentage) setPercentage(saved.percentage);
          if (saved.chapterTitle) setChapterTitle(saved.chapterTitle);
        }

        const formats = (bookMeta.formats || []).filter((f) => f.canRead);
        const savedFormatAvailable = saved?.format && formats.some((f) => f.type === saved.format);
        const illustrated = isIllustratedBook(bookMeta);

        const preferredOrder = illustrated
          ? ['pdf', 'epub', 'html', 'txt']
          : ['epub', 'html', 'pdf', 'txt'];

        const initialFmt = savedFormatAvailable
          ? saved.format
          : (preferredOrder.find((t) => formats.some((f) => f.type === t)) || formats[0]?.type || '');

        if (!initialFmt) {
          setErrorMsg('No internally readable formats are verified for this book.');
        }
        setActiveFormat(initialFmt);
      } catch (err) {
        if (mounted) {
          setErrorMsg(err.response?.data?.message || 'Unable to open this book inside the reader.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    init();
    return () => {
      mounted = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [id]);

  // Apply EPUB theme & font styles cleanly inside EPUB iframe
  const applyEpubTheme = useCallback(
    (rendition) => {
      if (!rendition) return;
      const t = THEMES[theme] || THEMES.light;
      rendition.themes.default({
        html: {
          margin: '0 !important',
          padding: '0 !important'
        },
        body: {
          background: `${t.paperBg} !important`,
          color: `${t.text} !important`,
          'font-size': `${fontSize}px !important`,
          'line-height': `${lineHeight} !important`,
          'font-family': 'Georgia, Cambria, "Times New Roman", serif !important',
          'padding-top': '18px !important',
          'padding-bottom': '18px !important',
          margin: '0 !important'
        },
        'p, div, span, li, blockquote': {
          color: `${t.text} !important`,
          'line-height': `${lineHeight} !important`
        },
        p: {
          'margin-bottom': '0.75em !important',
          'text-align': 'justify !important'
        },
        'h1, h2, h3, h4': {
          color: `${t.text} !important`,
          'break-after': 'avoid !important'
        },
        img: {
          'max-width': '100% !important',
          'max-height': `${Math.max(200, bookDimensions.frameH - 80)}px !important`,
          height: 'auto !important',
          'object-fit': 'contain !important'
        }
      });
    },
    [theme, fontSize, lineHeight, bookDimensions.frameH]
  );

  // Update EPUB theme/font without re-fetching archive
  useEffect(() => {
    if (activeFormat === 'epub' && epubRenditionRef.current) {
      applyEpubTheme(epubRenditionRef.current);
    }
  }, [activeFormat, applyEpubTheme]);

  // Resize EPUB rendition dynamically when container dimensions or spread mode change
  useEffect(() => {
    const rendition = epubRenditionRef.current;
    if (activeFormat !== 'epub' || !rendition || bookDimensions.frameW <= 0 || bookDimensions.frameH <= 0) {
      return;
    }
    try {
      rendition.spread(effectiveDouble ? 'always' : 'none', 820);
      rendition.resize(bookDimensions.frameW, bookDimensions.frameH);
    } catch {}
  }, [activeFormat, bookDimensions.frameW, bookDimensions.frameH, effectiveDouble]);

  // Compute DOM-paginated pages for TXT & HTML cleanly whenever content or dimensions change
  const paginatedTxt = useMemo(() => {
    if (activeFormat !== 'txt' || !rawTxt || bookDimensions.singlePageW < 150) return [];
    return paginateTextContent({
      text: rawTxt,
      pageWidth: bookDimensions.singlePageW,
      pageHeight: bookDimensions.frameH - 36,
      fontSize,
      lineHeight
    });
  }, [activeFormat, rawTxt, bookDimensions.singlePageW, bookDimensions.frameH, fontSize, lineHeight]);

  const paginatedHtml = useMemo(() => {
    if (activeFormat !== 'html' || !rawHtml || bookDimensions.singlePageW < 150) {
      return { pages: [], toc: [] };
    }
    return paginateHtmlContent({
      html: rawHtml,
      pageWidth: bookDimensions.singlePageW,
      pageHeight: bookDimensions.frameH - 36,
      fontSize,
      lineHeight
    });
  }, [activeFormat, rawHtml, bookDimensions.singlePageW, bookDimensions.frameH, fontSize, lineHeight]);

  // Sync TOC and page count for TXT / HTML
  useEffect(() => {
    if (activeFormat === 'txt' && paginatedTxt.length > 0) {
      setTotalPages(paginatedTxt.length);
      const savedPg = initialProgressRef.current?.format === 'txt'
        ? initialProgressRef.current.currentPage
        : null;
      setCurrentPage((prev) => {
        const target = prev === 1 && savedPg ? savedPg : prev;
        const clamped = Math.min(Math.max(1, target), paginatedTxt.length);
        return effectiveDouble && clamped % 2 === 0 ? Math.max(1, clamped - 1) : clamped;
      });
    } else if (activeFormat === 'html' && paginatedHtml.pages.length > 0) {
      setTotalPages(paginatedHtml.pages.length);
      setTocItems(paginatedHtml.toc || []);
      const savedPg = initialProgressRef.current?.format === 'html'
        ? initialProgressRef.current.currentPage
        : null;
      setCurrentPage((prev) => {
        const target = prev === 1 && savedPg ? savedPg : prev;
        const clamped = Math.min(Math.max(1, target), paginatedHtml.pages.length);
        return effectiveDouble && clamped % 2 === 0 ? Math.max(1, clamped - 1) : clamped;
      });
    }
  }, [activeFormat, paginatedTxt, paginatedHtml, effectiveDouble]);

  // Save TXT / HTML progress when page updates
  useEffect(() => {
    if ((activeFormat === 'txt' || activeFormat === 'html') && totalPages > 0) {
      const visibleEnd = effectiveDouble ? Math.min(totalPages, currentPage + 1) : currentPage;
      const pct = Math.round((visibleEnd / totalPages) * 100);
      setPercentage(pct);
      const loc = `${activeFormat}:${currentPage}`;
      setCurrentLocation(loc);
      persistProgress({
        format: activeFormat,
        location: loc,
        currentPage,
        totalPages,
        percentage: pct,
        readerSettings: { theme, fontSize, lineHeight }
      });
    }
  }, [activeFormat, currentPage, totalPages, effectiveDouble, theme, fontSize, lineHeight, persistProgress]);

  const stageReady = stageSize.width > 0 && stageSize.height > 0;

  // Primary Format Loader (EPUB / PDF / TXT / HTML)
  useEffect(() => {
    if (!meta || !activeFormat) return;
    if (activeFormat === 'epub' && (stageSize.width < 120 || stageSize.height < 120)) return;

    let cancelled = false;
    const controller = new AbortController();

    const cleanupEpub = () => {
      if (epubRenditionRef.current) {
        try { epubRenditionRef.current.destroy(); } catch {}
        epubRenditionRef.current = null;
      }
      if (epubBookRef.current) {
        try { epubBookRef.current.destroy(); } catch {}
        epubBookRef.current = null;
      }
      epubLocationsReadyRef.current = false;
    };

    const cleanupPdf = () => {
      pdfRenderTasksRef.current.forEach((t) => { try { t.cancel(); } catch {} });
      pdfRenderTasksRef.current = [];
      pdfPageCacheRef.current.clear();
      pdfBoundsCacheRef.current.clear();
    };

    const loadFormat = async () => {
      cleanupEpub();
      cleanupPdf();
      setContentLoading(true);
      setErrorMsg('');
      setTocItems([]);
      setRawTxt('');
      setRawHtml('');
      setPdfDoc(null);
      setCurrentPage(1);
      setTotalPages(1);

      const streamUrl = `${baseUrl}/books/${meta._id}/read?stream=true&format=${activeFormat}`;
      const timeoutMs = activeFormat === 'pdf' ? 35000 : 22000;
      const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

      try {
        if (activeFormat === 'epub') {
          const resp = await fetch(streamUrl, { signal: controller.signal });
          if (!resp.ok) throw new Error(`HTTP ${resp.status} while loading EPUB`);
          const buffer = await resp.arrayBuffer();
          if (cancelled) return;

          if (!isValidEpubBuffer(buffer)) {
            throw new Error('Provider returned a non-EPUB file instead of a valid EPUB archive.');
          }

          if (!epubContainerRef.current) {
            throw new Error('Reader container failed to initialize.');
          }

          const book = ePub(buffer);
          epubBookRef.current = book;

          await Promise.race([
            book.ready,
            new Promise((_, reject) => setTimeout(() => reject(new Error('EPUB parsing timed out.')), 15000))
          ]);
          if (cancelled || !epubContainerRef.current) return;

          const rendition = book.renderTo(epubContainerRef.current, {
            width: bookDimensions.frameW,
            height: bookDimensions.frameH,
            flow: 'paginated',
            manager: 'default',
            spread: effectiveDouble ? 'always' : 'none',
            minSpreadWidth: 820
          });
          epubRenditionRef.current = rendition;
          applyEpubTheme(rendition);

          const savedCfi = initialProgressRef.current?.format === 'epub'
            ? initialProgressRef.current.location
            : undefined;

          await rendition.display(savedCfi || undefined);
          if (cancelled) return;

          const nav = await book.loaded.navigation.catch(() => null);
          if (!cancelled && nav?.toc) {
            setTocItems(nav.toc.map((t) => ({ label: (t.label || 'Chapter').trim(), href: t.href })));
          }

          // Generate paginated location map in background for accurate page numbers & Go-to-page
          book.locations.generate(1200).then(() => {
            if (cancelled) return;
            epubLocationsReadyRef.current = true;
            const totalLocs = Math.max(1, book.locations.length());
            setTotalPages(totalLocs);
            const curLoc = rendition.currentLocation();
            if (curLoc?.start?.cfi) {
              const idx = book.locations.locationFromCfi(curLoc.start.cfi) || 0;
              setCurrentPage(Math.min(totalLocs, Math.max(1, idx + 1)));
            }
          }).catch(() => {});

          rendition.on('relocated', (loc) => {
            if (cancelled) return;
            const cfi = loc?.start?.cfi || '';
            let pct = Math.round((loc?.start?.percentage || 0) * 100);
            if (epubLocationsReadyRef.current && book.locations.length() > 0 && cfi) {
              const totalLocs = book.locations.length();
              const idx = book.locations.locationFromCfi(cfi) || 0;
              pct = Math.round((book.locations.percentageFromCfi(cfi) || 0) * 100);
              setTotalPages(totalLocs);
              setCurrentPage(Math.min(totalLocs, Math.max(1, idx + 1)));
            } else if (loc?.start?.displayed?.page) {
              setCurrentPage(loc.start.displayed.page);
              setTotalPages(loc.start.displayed.total || 1);
            }
            setCurrentLocation(cfi);
            setPercentage(pct);
            persistProgress({
              format: 'epub',
              location: cfi,
              percentage: pct,
              readerSettings: {
                theme: settingsRef.current.theme,
                fontSize: settingsRef.current.fontSize
              }
            });
          });

          // Keyboard & touch gestures inside EPUB iframe
          rendition.on('keydown', (e) => {
            if (e.key === 'ArrowRight') rendition.next();
            if (e.key === 'ArrowLeft') rendition.prev();
          });

          let iframeTouchX = null;
          rendition.on('touchstart', (e) => {
            iframeTouchX = e.changedTouches?.[0]?.clientX ?? null;
          });
          rendition.on('touchend', (e) => {
            if (iframeTouchX === null) return;
            const dx = (e.changedTouches?.[0]?.clientX ?? iframeTouchX) - iframeTouchX;
            if (dx < -45) rendition.next();
            else if (dx > 45) rendition.prev();
            iframeTouchX = null;
          });
        } else if (activeFormat === 'pdf') {
          const resp = await fetch(streamUrl, { signal: controller.signal });
          if (!resp.ok) throw new Error(`HTTP ${resp.status} while loading PDF`);
          const buffer = await resp.arrayBuffer();
          if (cancelled) return;

          if (!isValidPdfBuffer(buffer)) {
            throw new Error('Provider returned an invalid PDF document.');
          }

          const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
          if (cancelled) return;

          setPdfDoc(doc);
          setTotalPages(doc.numPages);
          const savedPg = initialProgressRef.current?.format === 'pdf'
            ? Math.min(Math.max(initialProgressRef.current.currentPage || 1, 1), doc.numPages)
            : 1;
          setCurrentPage(effectiveDouble && savedPg % 2 === 0 ? Math.max(1, savedPg - 1) : savedPg);
        } else if (activeFormat === 'txt') {
          const res = await api.get(`/books/${meta._id}/read`, {
            params: { stream: true, format: 'txt' },
            signal: controller.signal
          });
          if (cancelled) return;
          setRawTxt(res.data.text || '');
        } else if (activeFormat === 'html') {
          const res = await api.get(`/books/${meta._id}/read`, {
            params: { stream: true, format: 'html' },
            signal: controller.signal
          });
          if (cancelled) return;
          setRawHtml(DOMPurify.sanitize(res.data.html || ''));
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err.name === 'AbortError'
          ? `Loading ${activeFormat.toUpperCase()} timed out.`
          : (err.message || `Failed to open ${activeFormat.toUpperCase()}.`);
        setFailedFormats((prev) => new Set([...prev, activeFormat]));
        setErrorMsg(msg);
      } finally {
        clearTimeout(timeoutHandle);
        if (!cancelled) setContentLoading(false);
      }
    };

    loadFormat();
    return () => {
      cancelled = true;
      controller.abort();
      cleanupEpub();
      cleanupPdf();
    };
  }, [meta, activeFormat, retryNonce, baseUrl, stageReady]);

  // Render PDF fit-page canvases + smart margin-trimming + preload adjacent pages
  useEffect(() => {
    if (activeFormat !== 'pdf' || !pdfDoc || bookDimensions.singlePageW < 150) return;
    let cancelled = false;

    pdfRenderTasksRef.current.forEach((t) => { try { t.cancel(); } catch {} });
    pdfRenderTasksRef.current = [];

    const getCachedPdfPage = async (num) => {
      if (pdfPageCacheRef.current.has(num)) return pdfPageCacheRef.current.get(num);
      const page = await pdfDoc.getPage(num);
      if (pdfPageCacheRef.current.size > 12) {
        const oldest = pdfPageCacheRef.current.keys().next().value;
        pdfPageCacheRef.current.delete(oldest);
      }
      pdfPageCacheRef.current.set(num, page);
      return page;
    };

    const getCachedBounds = async (num, page) => {
      if (pdfBoundsCacheRef.current.has(num)) return pdfBoundsCacheRef.current.get(num);
      const bounds = await detectPdfContentBounds(page);
      if (pdfBoundsCacheRef.current.size > 40) {
        const oldest = pdfBoundsCacheRef.current.keys().next().value;
        pdfBoundsCacheRef.current.delete(oldest);
      }
      pdfBoundsCacheRef.current.set(num, bounds);
      return bounds;
    };

    const preparePageEntry = async (pageNum) => {
      if (pageNum < 1 || pageNum > pdfDoc.numPages) return null;
      const page = await getCachedPdfPage(pageNum);
      if (cancelled) return null;
      const bounds = await getCachedBounds(pageNum, page);
      if (cancelled) return null;
      const baseVp = page.getViewport({ scale: 1 });
      const contentW = Math.max(1, baseVp.width * (bounds.rightFrac - bounds.leftFrac));
      const contentH = Math.max(1, baseVp.height * (bounds.bottomFrac - bounds.topFrac));
      return { pageNum, page, bounds, baseVp, contentW, contentH };
    };

    const renderEntryToCanvas = async (entry, canvas, fitScale) => {
      if (!entry || !canvas || cancelled) return;

      const displayScale = fitScale * pdfZoom;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const renderScale = displayScale * dpr;

      const cssW = Math.max(1, Math.floor(entry.contentW * displayScale));
      const cssH = Math.max(1, Math.floor(entry.contentH * displayScale));
      const renderW = Math.max(1, Math.round(entry.contentW * renderScale));
      const renderH = Math.max(1, Math.round(entry.contentH * renderScale));

      const offsetX = -(entry.bounds.leftFrac * entry.baseVp.width * renderScale);
      const offsetY = -(entry.bounds.topFrac * entry.baseVp.height * renderScale);
      const renderViewport = entry.page.getViewport({ scale: renderScale, offsetX, offsetY });

      canvas.width = renderW;
      canvas.height = renderH;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const task = entry.page.render({
        canvasContext: ctx,
        viewport: renderViewport,
        background: '#FFFFFF'
      });
      pdfRenderTasksRef.current.push(task);
      await task.promise.catch((e) => {
        if (e?.name !== 'RenderingCancelledException') throw e;
      });
    };

    const runRender = async () => {
      const hasRight = effectiveDouble && currentPage + 1 <= pdfDoc.numPages;
      const [leftEntry, rightEntry] = await Promise.all([
        preparePageEntry(currentPage),
        hasRight ? preparePageEntry(currentPage + 1) : Promise.resolve(null)
      ]);
      if (cancelled || !leftEntry) return;

      // Exact inner dimensions inside border (2px) + spread padding (px-1 = 8px, gap-1.5 = 6px) + 8px vertical air
      const maxW = hasRight
        ? Math.max(120, Math.floor((bookDimensions.frameW - 16) / 2))
        : Math.max(120, bookDimensions.frameW - 10);
      const maxH = Math.max(160, bookDimensions.frameH - 10);

      const refContentW = rightEntry ? Math.max(leftEntry.contentW, rightEntry.contentW) : leftEntry.contentW;
      const refContentH = rightEntry ? Math.max(leftEntry.contentH, rightEntry.contentH) : leftEntry.contentH;
      const fitScale = Math.min(maxW / refContentW, maxH / refContentH);

      await renderEntryToCanvas(leftEntry, pdfLeftCanvasRef.current, fitScale);
      if (rightEntry && !cancelled) {
        await renderEntryToCanvas(rightEntry, pdfRightCanvasRef.current, fitScale);
      }

      if (cancelled) return;
      const visibleEnd = effectiveDouble ? Math.min(pdfDoc.numPages, currentPage + 1) : currentPage;
      const pct = Math.round((visibleEnd / pdfDoc.numPages) * 100);
      setPercentage(pct);
      setCurrentLocation(`page:${currentPage}`);
      persistProgress({
        format: 'pdf',
        location: `page:${currentPage}`,
        currentPage,
        totalPages: pdfDoc.numPages,
        percentage: pct,
        readerSettings: { theme, fontSize }
      });

      // Preload nearby pages and their bounds silently
      const step = effectiveDouble ? 2 : 1;
      [currentPage + step, currentPage + step + 1, currentPage - step].forEach((n) => {
        if (n >= 1 && n <= pdfDoc.numPages) {
          getCachedPdfPage(n)
            .then((p) => getCachedBounds(n, p))
            .catch(() => {});
        }
      });
    };

    runRender().catch(() => {});
    return () => { cancelled = true; };
  }, [activeFormat, pdfDoc, currentPage, bookDimensions, effectiveDouble, pdfZoom, theme, fontSize, persistProgress]);

  // Unified page turn handlers
  const stepSize = effectiveDouble ? 2 : 1;

  const handleNext = useCallback(() => {
    setTurnDirection(1);
    if (activeFormat === 'epub' && epubRenditionRef.current) {
      epubRenditionRef.current.next();
    } else if (currentPage + (effectiveDouble ? 2 : 1) <= totalPages) {
      setCurrentPage((p) => Math.min(totalPages, p + stepSize));
    }
  }, [activeFormat, currentPage, totalPages, effectiveDouble, stepSize]);

  const handlePrev = useCallback(() => {
    setTurnDirection(-1);
    if (activeFormat === 'epub' && epubRenditionRef.current) {
      epubRenditionRef.current.prev();
    } else if (currentPage > 1) {
      setCurrentPage((p) => Math.max(1, p - stepSize));
    }
  }, [activeFormat, currentPage, stepSize]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  const handleGoToPage = (e) => {
    e.preventDefault();
    const target = parseInt(goToInput, 10);
    if (isNaN(target) || target < 1 || target > totalPages) return;

    setTurnDirection(target >= currentPage ? 1 : -1);
    if (activeFormat === 'epub' && epubBookRef.current && epubRenditionRef.current && epubLocationsReadyRef.current) {
      const pct = Math.max(0, Math.min(1, (target - 1) / Math.max(1, totalPages - 1)));
      const cfi = epubBookRef.current.locations.cfiFromPercentage(pct);
      if (cfi) epubRenditionRef.current.display(cfi);
    } else {
      const aligned = effectiveDouble && target % 2 === 0 ? Math.max(1, target - 1) : target;
      setCurrentPage(aligned);
    }
    setGoToInput('');
  };

  const handlePointerDown = (e) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
  };

  const handlePointerUp = (e) => {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    pointerStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  const handleAddBookmark = async () => {
    const loc = currentLocation || `${activeFormat}:${currentPage}`;
    const label = chapterTitle || `${activeFormat.toUpperCase()} · Page ${currentPage} (${percentage}%)`;
    const nextBookmarks = [
      ...bookmarks.filter((b) => b.location !== loc),
      { label, location: loc, percentage, page: currentPage }
    ];
    setBookmarks(nextBookmarks);
    try {
      await api.put(`/books/${id}/progress`, {
        format: activeFormat,
        location: loc,
        currentPage,
        totalPages,
        percentage,
        bookmarks: nextBookmarks,
        readerSettings: { theme, fontSize }
      });
      toast.success('Bookmark saved');
    } catch {
      toast.error('Login required to save bookmarks permanently');
    }
  };

  const handleJumpBookmark = (bm) => {
    if (activeFormat === 'epub' && epubRenditionRef.current && bm.location) {
      epubRenditionRef.current.display(bm.location);
    } else if (bm.page) {
      const pg = Math.min(totalPages, Math.max(1, bm.page));
      setCurrentPage(effectiveDouble && pg % 2 === 0 ? Math.max(1, pg - 1) : pg);
    }
    setShowBookmarks(false);
  };

  const handleRemoveBookmark = async (loc) => {
    const nextBookmarks = bookmarks.filter((b) => b.location !== loc);
    setBookmarks(nextBookmarks);
    await api.put(`/books/${id}/progress`, { bookmarks: nextBookmarks }).catch(() => {});
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && readerRootRef.current) {
      readerRootRef.current.requestFullscreen?.();
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.();
    }
  };

  const availableFormats = useMemo(
    () => (meta?.formats || []).filter((f) => f.canRead && !failedFormats.has(f.type)),
    [meta, failedFormats]
  );

  const alternativeFormats = useMemo(
    () => (meta?.formats || []).filter((f) => f.canRead && f.type !== activeFormat && !failedFormats.has(f.type)),
    [meta, activeFormat, failedFormats]
  );

  const activeTheme = THEMES[theme] || THEMES.light;
  const downloadableFmt = meta?.formats?.find((f) => f.canDownload);
  const currentPagesData = activeFormat === 'txt' ? paginatedTxt : activeFormat === 'html' ? paginatedHtml.pages : [];
  const canAdjustTypography = activeFormat === 'epub' || activeFormat === 'txt' || activeFormat === 'html';

  if (loading) {
    return (
      <div className="h-[calc(100vh-5.5rem)] flex items-center justify-center bg-[#ECEEE8] rounded-3xl border border-[#DDE4DF]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#143D30] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#13261F]">Preparing your reading room...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={readerRootRef}
      className={`flex flex-col overflow-hidden transition-colors select-none ${
        isFullscreen ? 'h-screen w-screen rounded-none' : 'h-[calc(100dvh-7rem)] md:h-[calc(100dvh-8.25rem)] rounded-3xl border shadow-elevated'
      }`}
      style={{
        backgroundColor: activeTheme.shellBg,
        color: activeTheme.text,
        borderColor: activeTheme.border
      }}
    >
      {/* Compact Reader Toolbar */}
      <header
        className="px-3 sm:px-5 py-2 border-b flex flex-wrap items-center justify-between gap-2 flex-shrink-0 z-20"
        style={{ backgroundColor: activeTheme.toolbarBg, borderColor: activeTheme.border }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to={`/user/books/${id}`}
            className="p-1.5 rounded-xl hover:bg-black/5 transition-colors"
            title="Back to Book Details"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold truncate max-w-[160px] sm:max-w-xs md:max-w-sm">
              {meta?.title || 'Book Reader'}
            </h1>
            <p className="text-[10px] opacity-70 truncate">
              {meta?.author} · {percentage}% read
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Verified Format Selector */}
          {availableFormats.length > 0 && (
            <select
              value={activeFormat}
              onChange={(e) => {
                setErrorMsg('');
                setActiveFormat(e.target.value);
              }}
              aria-label="Select reading format"
              className="px-2.5 py-1 rounded-xl text-[11px] font-bold uppercase bg-black/5 border border-black/10 outline-none"
            >
              {availableFormats.map((f) => (
                <option key={f.type} value={f.type} className="text-slate-900">
                  {f.type.toUpperCase()}
                </option>
              ))}
            </select>
          )}

          {/* Font Size Presets (EPUB / TXT / HTML only) */}
          {canAdjustTypography && (
            <div className="hidden sm:flex items-center gap-0.5 bg-black/5 p-0.5 rounded-xl">
              <Type className="w-3.5 h-3.5 mx-1.5 opacity-60" />
              {FONT_SIZES.map((fs) => (
                <button
                  key={fs.value}
                  onClick={() => setFontSize(fs.value)}
                  className={`px-1.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    fontSize === fs.value ? 'bg-[#143D30] text-white' : 'hover:bg-black/10'
                  }`}
                  title={`${fs.value}px`}
                >
                  {fs.label}
                </button>
              ))}
            </div>
          )}

          {/* PDF Zoom Controls (PDF only) */}
          {activeFormat === 'pdf' && (
            <div className="flex items-center gap-1 bg-black/5 px-2 py-1 rounded-xl text-[10px] font-bold">
              <button
                onClick={() => setPdfZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
                className="p-0.5 hover:bg-black/10 rounded"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span>{Math.round(pdfZoom * 100)}%</span>
              <button
                onClick={() => setPdfZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="p-0.5 hover:bg-black/10 rounded"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Brightness Control */}
          <label className="hidden md:flex items-center gap-1.5 bg-black/5 px-2.5 py-1 rounded-xl text-[10px] font-semibold" title="Reading brightness">
            <Sun className="w-3.5 h-3.5 opacity-70" />
            <input
              type="range"
              min="75"
              max="115"
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-14 accent-[#257A63] cursor-pointer"
            />
          </label>

          {/* Theme Switcher */}
          <div className="flex items-center rounded-xl bg-black/5 p-0.5">
            <button
              onClick={() => setTheme('light')}
              className={`p-1 rounded-lg ${theme === 'light' ? 'bg-white text-slate-900 shadow-sm' : ''}`}
              title="Light mode"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme('sepia')}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                theme === 'sepia' ? 'bg-[#F4ECD8] text-[#433422] shadow-sm' : ''
              }`}
              title="Sepia mode"
            >
              Sepia
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-1 rounded-lg ${theme === 'dark' ? 'bg-slate-800 text-white shadow-sm' : ''}`}
              title="Dark mode"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Single vs Double Page Mode (Desktop) */}
          {stageSize.width >= 820 && (
            <div className="flex items-center rounded-xl bg-black/5 p-0.5">
              <button
                onClick={() => setLayoutMode('single')}
                className={`p-1 rounded-lg ${layoutMode === 'single' ? 'bg-white text-slate-900 shadow-sm' : ''}`}
                title="Single-page mode"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setLayoutMode('double')}
                className={`p-1 rounded-lg ${layoutMode === 'double' ? 'bg-white text-slate-900 shadow-sm' : ''}`}
                title="Double-page book spread"
              >
                <Columns className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TOC & Bookmarks */}
          <button
            onClick={() => { setShowToc((v) => !v); setShowBookmarks(false); }}
            className={`p-1.5 rounded-xl ${showToc ? 'bg-[#143D30] text-white' : 'bg-black/5 hover:bg-black/10'}`}
            title="Table of Contents"
          >
            <List className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleAddBookmark}
            className="p-1.5 rounded-xl bg-black/5 hover:bg-black/10"
            title="Add Bookmark"
          >
            <Bookmark className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => { setShowBookmarks((v) => !v); setShowToc(false); }}
            className={`px-2 py-1 rounded-xl text-[10px] font-bold ${
              showBookmarks ? 'bg-[#143D30] text-white' : 'bg-black/5 hover:bg-black/10'
            }`}
          >
            Marks ({bookmarks.length})
          </button>

          {downloadableFmt && (
            <a
              href={`${baseUrl}/books/${meta._id}/download?format=${downloadableFmt.type}`}
              className="p-1.5 rounded-xl bg-black/5 hover:bg-black/10"
              title={`Download ${downloadableFmt.type.toUpperCase()}`}
            >
              <Download className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-xl bg-black/5 hover:bg-black/10"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Thin Reading Progress Bar */}
      <div className="h-1 w-full bg-black/10 flex-shrink-0">
        <div className="h-full bg-[#257A63] transition-all duration-300" style={{ width: `${percentage}%` }} />
      </div>

      {/* Main Scroll-Free Book Stage */}
      <div className="flex-1 flex relative overflow-hidden min-h-0">
        {/* TOC Drawer */}
        {showToc && (
          <aside
            className="w-64 sm:w-72 border-r p-4 overflow-y-auto flex-shrink-0 z-20"
            style={{ backgroundColor: activeTheme.toolbarBg, borderColor: activeTheme.border }}
          >
            <h3 className="text-[11px] font-bold uppercase tracking-wider opacity-70 mb-3">Table of Contents</h3>
            {tocItems.length === 0 ? (
              <p className="text-xs opacity-60">No chapter index detected for this format.</p>
            ) : (
              <div className="space-y-1">
                {tocItems.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (activeFormat === 'epub' && epubRenditionRef.current && item.href) {
                        epubRenditionRef.current.display(item.href);
                        setChapterTitle(item.label);
                      } else if (item.page) {
                        const pg = Math.min(totalPages, Math.max(1, item.page));
                        setCurrentPage(effectiveDouble && pg % 2 === 0 ? Math.max(1, pg - 1) : pg);
                      }
                      setShowToc(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl text-xs hover:bg-black/10 transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="truncate">{item.label}</span>
                    {item.page && <span className="text-[10px] opacity-60 font-mono">{item.page}</span>}
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* Bookmarks Drawer */}
        {showBookmarks && (
          <aside
            className="w-64 sm:w-72 border-r p-4 overflow-y-auto flex-shrink-0 z-20"
            style={{ backgroundColor: activeTheme.toolbarBg, borderColor: activeTheme.border }}
          >
            <h3 className="text-[11px] font-bold uppercase tracking-wider opacity-70 mb-3">Bookmarks</h3>
            {bookmarks.length === 0 ? (
              <p className="text-xs opacity-60">No bookmarks yet. Tap the bookmark button to save your page.</p>
            ) : (
              <div className="space-y-2">
                {bookmarks.map((bm, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-black/5">
                    <button onClick={() => handleJumpBookmark(bm)} className="text-left text-xs font-semibold truncate flex-1">
                      {bm.label}
                    </button>
                    <button onClick={() => handleRemoveBookmark(bm.location)} className="text-red-500 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* Centered Physical Book Viewport */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="flex-1 flex items-center justify-center relative overflow-hidden p-2 sm:p-4"
        >
          {/* Left Page-Turn Arrow / Corner Zone */}
          {!errorMsg && (
            <button
              onClick={handlePrev}
              aria-label="Previous page"
              className="hidden sm:flex absolute left-2 z-10 w-9 h-14 items-center justify-center rounded-2xl bg-black/5 hover:bg-black/15 transition-colors opacity-70 hover:opacity-100"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {/* Physical Open Book Frame */}
          <div
            className="relative rounded-2xl overflow-hidden transition-all duration-200 flex"
            style={{
              width: `${bookDimensions.frameW}px`,
              height: `${bookDimensions.frameH}px`,
              backgroundColor: activeFormat === 'pdf' ? '#FFFFFF' : activeTheme.paperBg,
              color: activeFormat === 'pdf' ? '#13261F' : activeTheme.text,
              border: `1px solid ${activeTheme.border}`,
              boxShadow: '0 22px 48px -14px rgba(19, 38, 31, 0.28), 0 4px 14px -4px rgba(19, 38, 31, 0.12)',
              filter: `brightness(${brightness}%)`
            }}
          >
            {/* Center Spine Shadow in Double-Page Mode */}
            {effectiveDouble && !errorMsg && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-5 z-10"
                style={{
                  background:
                    'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.09) 48%, rgba(0,0,0,0.14) 50%, rgba(0,0,0,0.09) 52%, rgba(0,0,0,0) 100%)'
                }}
              />
            )}

            {/* EPUB Container — ALWAYS MOUNTED so epubContainerRef.current is never null */}
            {activeFormat === 'epub' && (
              <div
                ref={epubContainerRef}
                style={{ width: `${bookDimensions.frameW}px`, height: `${bookDimensions.frameH}px` }}
                className="overflow-hidden"
              />
            )}

            {/* PDF Fit-Page Single / Double Spread */}
            {activeFormat === 'pdf' && pdfDoc && !errorMsg && (
              <div className={`w-full h-full ${pdfZoom > 1 ? 'overflow-auto' : 'flex items-center justify-center overflow-hidden'}`}>
                <div className={`flex items-center justify-center gap-1.5 px-1 ${pdfZoom > 1 ? 'min-w-full min-h-full py-1' : 'w-full h-full'}`}>
                  <div className={`${pdfZoom > 1 ? 'flex-none' : 'flex-1 h-full overflow-hidden'} flex items-center justify-center`}>
                    <canvas ref={pdfLeftCanvasRef} className="block rounded-sm" />
                  </div>
                  {effectiveDouble && currentPage + 1 <= totalPages && (
                    <div className={`${pdfZoom > 1 ? 'flex-none' : 'flex-1 h-full overflow-hidden'} flex items-center justify-center`}>
                      <canvas ref={pdfRightCanvasRef} className="block rounded-sm" />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TXT / HTML DOM-Paginated Physical Book Spread */}
            {(activeFormat === 'txt' || activeFormat === 'html') && currentPagesData.length > 0 && !errorMsg && (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeFormat}-${currentPage}-${effectiveDouble}`}
                  initial={{ opacity: 0, x: turnDirection >= 0 ? 18 : -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: turnDirection >= 0 ? -18 : 18 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full h-full flex overflow-hidden"
                >
                  {/* Left / Single Page */}
                  <div
                    className="h-full overflow-hidden flex flex-col justify-between relative"
                    style={{
                      width: `${bookDimensions.singlePageW}px`,
                      padding: '24px 28px 12px 28px'
                    }}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      if (e.clientX - rect.left < rect.width * 0.22) handlePrev();
                      else if (!effectiveDouble && e.clientX - rect.left > rect.width * 0.78) handleNext();
                    }}
                  >
                    <div
                      className="overflow-hidden flex-1"
                      style={{
                        fontSize: `${fontSize}px`,
                        lineHeight,
                        fontFamily: 'Georgia, Cambria, "Times New Roman", serif'
                      }}
                      dangerouslySetInnerHTML={{ __html: currentPagesData[currentPage - 1]?.html || '' }}
                    />
                    <div className="pt-2 text-center text-[10px] font-mono opacity-55 flex-shrink-0">
                      {currentPage}
                    </div>
                  </div>

                  {/* Right Page in Double Spread */}
                  {effectiveDouble && (
                    <div
                      className="h-full overflow-hidden flex flex-col justify-between relative"
                      style={{
                        width: `${bookDimensions.singlePageW}px`,
                        padding: '24px 28px 12px 28px'
                      }}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        if (e.clientX - rect.left > rect.width * 0.75) handleNext();
                      }}
                    >
                      <div
                        className="overflow-hidden flex-1"
                        style={{
                          fontSize: `${fontSize}px`,
                          lineHeight,
                          fontFamily: 'Georgia, Cambria, "Times New Roman", serif'
                        }}
                        dangerouslySetInnerHTML={{ __html: currentPagesData[currentPage]?.html || '' }}
                      />
                      <div className="pt-2 text-center text-[10px] font-mono opacity-55 flex-shrink-0">
                        {currentPage < totalPages ? currentPage + 1 : ''}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}

            {/* Loading Overlay (never unmounts EPUB container!) */}
            {contentLoading && !errorMsg && (
              <div
                className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 backdrop-blur-sm"
                style={{ backgroundColor: `${activeTheme.paperBg}E8` }}
              >
                <div className="w-8 h-8 border-2 border-[#257A63] border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-semibold">Loading {activeFormat.toUpperCase()} book...</p>
              </div>
            )}

            {/* Clear Error Overlay with Retry & Verified Format Fallback */}
            {errorMsg && (
              <div
                className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center"
                style={{ backgroundColor: activeTheme.paperBg }}
              >
                <div className="max-w-md space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <h2 className="font-editorial text-lg font-bold">
                    Unable to Open {activeFormat ? activeFormat.toUpperCase() : 'Book'}
                  </h2>
                  <p className="text-xs opacity-80 leading-relaxed">{errorMsg}</p>

                  {alternativeFormats.length > 0 && (
                    <p className="text-xs font-semibold text-[#257A63]">
                      Other verified internal formats available:{' '}
                      {alternativeFormats.map((f) => f.type.toUpperCase()).join(', ')}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {activeFormat && (
                      <button
                        onClick={() => {
                          setFailedFormats((prev) => {
                            const next = new Set(prev);
                            next.delete(activeFormat);
                            return next;
                          });
                          setRetryNonce((n) => n + 1);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#143D30] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#0D2B22]"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Retry {activeFormat.toUpperCase()}</span>
                      </button>
                    )}

                    {alternativeFormats.map((fmt) => (
                      <button
                        key={fmt.type}
                        onClick={() => {
                          setErrorMsg('');
                          setActiveFormat(fmt.type);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#257A63] text-white text-xs font-bold uppercase hover:bg-[#143D30]"
                      >
                        Open {fmt.type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Page-Turn Arrow / Corner Zone */}
          {!errorMsg && (
            <button
              onClick={handleNext}
              aria-label="Next page"
              className="hidden sm:flex absolute right-2 z-10 w-9 h-14 items-center justify-center rounded-2xl bg-black/5 hover:bg-black/15 transition-colors opacity-70 hover:opacity-100"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Footer Pagination Bar */}
      <footer
        className="px-4 py-2 border-t flex items-center justify-between gap-3 text-xs flex-shrink-0"
        style={{ backgroundColor: activeTheme.toolbarBg, borderColor: activeTheme.border }}
      >
        <button
          onClick={handlePrev}
          disabled={!errorMsg && activeFormat !== 'epub' && currentPage <= 1}
          className="px-3 py-1.5 rounded-xl bg-black/5 hover:bg-black/10 disabled:opacity-40 font-bold inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Previous</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] opacity-80">
            {effectiveDouble && activeFormat !== 'epub' && currentPage < totalPages
              ? `Pages ${currentPage}–${Math.min(totalPages, currentPage + 1)} of ${totalPages}`
              : `Page ${currentPage} of ${totalPages}`}
          </span>

          <form onSubmit={handleGoToPage} className="hidden sm:flex items-center gap-1">
            <input
              type="number"
              min="1"
              max={totalPages}
              value={goToInput}
              onChange={(e) => setGoToInput(e.target.value)}
              placeholder="Go to..."
              className="w-16 px-2 py-1 rounded-lg bg-black/5 border border-black/10 text-[11px] text-center outline-none"
            />
            <button type="submit" className="px-2 py-1 rounded-lg bg-[#143D30] text-white text-[10px] font-bold">
              Go
            </button>
          </form>
        </div>

        <button
          onClick={handleNext}
          disabled={!errorMsg && activeFormat !== 'epub' && currentPage + (effectiveDouble ? 1 : 0) >= totalPages}
          className="px-3 py-1.5 rounded-xl bg-black/5 hover:bg-black/10 disabled:opacity-40 font-bold inline-flex items-center gap-1"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
