import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getCachedCmsMediaUrl, resolveCmsMediaRef } from '../lib/cmsService';
import { Spin360Frame } from '../types/cms';

interface Vehicle360ViewerProps {
  frames: Spin360Frame[];
  fallbackImageUrl: string;
  vehicleName: string;
  rows?: number;
  reverseDirection?: boolean;
  compact?: boolean;
}

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

export function sortFramesByFilename<T extends { fileName?: string; url?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    naturalCollator.compare(a.fileName || a.url || '', b.fileName || b.url || ''),
  );
}

/**
 * Interactive multi-frame 360° exterior spin viewer.
 * Turns a numbered sequence of photographs into a fluid, inertia-driven 360° turntable
 * that can be rotated freely in any direction (horizontal 360° spin + vertical pitch/rows + zoom).
 * Renders onto a DPR-scaled canvas for zero-flicker frame transitions on mobile and desktop.
 */
export function Vehicle360Viewer({
  frames,
  fallbackImageUrl,
  vehicleName,
  rows = 1,
  reverseDirection = false,
  compact = false,
}: Vehicle360ViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const normalizedFrames = useMemo(() => {
    const valid = (frames || []).filter((f) => f && typeof f.url === 'string' && f.url.trim().length > 0);
    return valid;
  }, [frames]);

  const hasSequence = normalizedFrames.length > 1;
  const totalFrames = normalizedFrames.length;
  const safeRows = hasSequence
    ? Math.max(1, Math.min(Math.floor(rows) || 1, Math.max(1, Math.floor(totalFrames / 2))))
    : 1;
  const cols = hasSequence ? Math.max(1, Math.floor(totalFrames / safeRows)) : 1;

  // Frame images cache stored in refs to avoid React re-renders during 60fps spin
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const fallbackImgRef = useRef<HTMLImageElement | null>(null);
  const lastDrawnImgRef = useRef<HTMLImageElement | null>(null);

  // Physics & camera state in refs for silky 60fps animation loop
  const colFloatRef = useRef<number>(0);
  const rowFloatRef = useRef<number>(0);
  const velColRef = useRef<number>(0);
  const pitchRef = useRef<number>(0); // degrees (-16..16) for single-row vertical tilt
  const targetPitchRef = useRef<number>(0);
  const yawTiltRef = useRef<number>(0); // degrees (-18..18) for single-image fallback mode
  const targetYawTiltRef = useRef<number>(0);
  const zoomRef = useRef<number>(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef<boolean>(false);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPointerRef = useRef<{ x: number; y: number; time: number }>({ x: 0, y: 0, time: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const autoSpinRef = useRef<boolean>(false);
  const hasInteractedRef = useRef<boolean>(false);
  const prevColsRef = useRef<number>(cols);

  const [loadedCount, setLoadedCount] = useState(0);
  const [firstFrameReady, setFirstFrameReady] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [zoomUi, setZoomUi] = useState(1);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tiltTransform, setTiltTransform] = useState({ rx: 0, ry: 0 });

  // Preserve viewing angle ratio when switching color sequences with different frame counts
  useEffect(() => {
    if (prevColsRef.current > 1 && cols > 1 && prevColsRef.current !== cols) {
      const ratio = ((colFloatRef.current % prevColsRef.current) + prevColsRef.current) % prevColsRef.current / prevColsRef.current;
      colFloatRef.current = ratio * cols;
    } else if (cols <= 1) {
      colFloatRef.current = 0;
    }
    prevColsRef.current = cols;
  }, [cols]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  // Draw the current frame cleanly onto the DPR-scaled canvas
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let imgToDraw: HTMLImageElement | null = null;

    if (hasSequence) {
      const wrappedCol = ((Math.round(colFloatRef.current) % cols) + cols) % cols;
      const clampedRow = Math.max(0, Math.min(safeRows - 1, Math.round(rowFloatRef.current)));
      const frameIdx = Math.min(totalFrames - 1, clampedRow * cols + wrappedCol);
      imgToDraw = imagesRef.current[frameIdx] || null;

      // If exact frame hasn't finished decoding yet, pick nearest loaded frame so it never flashes blank
      if (!imgToDraw) {
        for (let offset = 1; offset < totalFrames; offset++) {
          const right = imagesRef.current[(frameIdx + offset) % totalFrames];
          if (right) {
            imgToDraw = right;
            break;
          }
          const left = imagesRef.current[(frameIdx - offset + totalFrames) % totalFrames];
          if (left) {
            imgToDraw = left;
            break;
          }
        }
      }
    } else {
      imgToDraw = imagesRef.current[0] || fallbackImgRef.current;
    }

    if (!imgToDraw) {
      imgToDraw = lastDrawnImgRef.current;
    }
    if (!imgToDraw || !imgToDraw.naturalWidth || !imgToDraw.naturalHeight) return;

    lastDrawnImgRef.current = imgToDraw;

    ctx.save();
    ctx.clearRect(0, 0, targetW, targetH);

    // Contain-fit inside the stage with clean breathing room
    const padX = targetW * 0.04;
    const padY = targetH * 0.05;
    const availW = Math.max(1, targetW - padX * 2);
    const availH = Math.max(1, targetH - padY * 2);
    const imgRatio = imgToDraw.naturalWidth / imgToDraw.naturalHeight;
    const boxRatio = availW / availH;

    let drawW = availW;
    let drawH = availH;
    if (imgRatio > boxRatio) {
      drawH = availW / imgRatio;
    } else {
      drawW = availH * imgRatio;
    }

    const z = zoomRef.current;
    const centerX = targetW / 2 + panRef.current.x * dpr;
    const centerY = targetH / 2 + panRef.current.y * dpr;
    const scaledW = drawW * z;
    const scaledH = drawH * z;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgToDraw, centerX - scaledW / 2, centerY - scaledH / 2, scaledW, scaledH);
    ctx.restore();
  }, [cols, hasSequence, safeRows, totalFrames]);

  // Progressive parallel loader for all 360° frames (or fallback photo)
  const frameKey = useMemo(
    () => normalizedFrames.map((f) => f.url).join('|') + '::' + (fallbackImageUrl || ''),
    [normalizedFrames, fallbackImageUrl],
  );

  useEffect(() => {
    let cancelled = false;
    const urlsToLoad =
      normalizedFrames.length > 0
        ? normalizedFrames.map((f) => f.url)
        : fallbackImageUrl
          ? [fallbackImageUrl]
          : [];

    imagesRef.current = new Array(urlsToLoad.length).fill(null);
    setLoadedCount(0);
    setFirstFrameReady(Boolean(lastDrawnImgRef.current));

    if (urlsToLoad.length === 0) return;

    const loadSingleImage = async (rawRef: string, index: number): Promise<void> => {
      try {
        const cached = getCachedCmsMediaUrl(rawRef);
        const resolved = cached !== null ? cached : await resolveCmsMediaRef(rawRef);
        if (!resolved || cancelled) return;

        await new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            if (!cancelled) {
              imagesRef.current[index] = img;
              if (index === 0 && !hasSequence) {
                fallbackImgRef.current = img;
              }
              setLoadedCount((prev) => prev + 1);
              if (index === 0) {
                setFirstFrameReady(true);
              }
              drawFrame();
            }
            resolve();
          };
          img.onerror = () => resolve();
          img.src = resolved;
        });
      } catch {
        // Skip broken individual frame silently
      }
    };

    const runBatchLoad = async () => {
      // Load frame 0 first so the vehicle renders immediately with zero perceived delay
      await loadSingleImage(urlsToLoad[0], 0);
      if (cancelled || urlsToLoad.length <= 1) return;

      // Load remaining frames in fast parallel waves of 8
      const batchSize = 8;
      for (let start = 1; start < urlsToLoad.length; start += batchSize) {
        if (cancelled) return;
        const slice = urlsToLoad.slice(start, start + batchSize);
        await Promise.all(slice.map((u, idx) => loadSingleImage(u, start + idx)));
      }
    };

    void runBatchLoad();

    return () => {
      cancelled = true;
    };
  }, [frameKey, normalizedFrames, fallbackImageUrl, hasSequence, drawFrame]);

  // ResizeObserver keeps canvas razor sharp without flashing blank
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => {
      drawFrame();
    });
    ro.observe(stage);
    drawFrame();
    return () => ro.disconnect();
  }, [drawFrame]);

  // Smooth 60fps animation loop for inertia, auto-spin, and subtle 3D pitch easing
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastRx = 0;
    let lastRy = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let needsDraw = false;

      if (hasSequence) {
        if (autoSpinRef.current && !isDraggingRef.current) {
          const speedColsPerSec = Math.max(6, cols * 0.24);
          colFloatRef.current += (reverseDirection ? -1 : 1) * speedColsPerSec * dt;
          needsDraw = true;
        } else if (!isDraggingRef.current && Math.abs(velColRef.current) > 0.005) {
          colFloatRef.current += velColRef.current * dt * 60;
          velColRef.current *= Math.pow(0.91, dt * 60);
          if (Math.abs(velColRef.current) < 0.005) velColRef.current = 0;
          needsDraw = true;
        }
      }

      // Smoothly ease 3D pitch & yaw tilt
      const pitchDiff = targetPitchRef.current - pitchRef.current;
      const yawDiff = targetYawTiltRef.current - yawTiltRef.current;
      if (Math.abs(pitchDiff) > 0.02 || Math.abs(yawDiff) > 0.02) {
        pitchRef.current += pitchDiff * Math.min(1, dt * 10);
        yawTiltRef.current += yawDiff * Math.min(1, dt * 10);
        const nextRx = Math.round(pitchRef.current * 20) / 20;
        const nextRy = Math.round(yawTiltRef.current * 20) / 20;
        if (nextRx !== lastRx || nextRy !== lastRy) {
          lastRx = nextRx;
          lastRy = nextRy;
          setTiltTransform({ rx: nextRx, ry: nextRy });
        }
      }

      if (needsDraw) {
        drawFrame();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [cols, drawFrame, hasSequence, reverseDirection]);

  // Track native fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.setTimeout(() => drawFrame(), 40);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [drawFrame]);

  const markInteracted = () => {
    if (!hasInteractedRef.current) {
      hasInteractedRef.current = true;
      setHasInteracted(true);
    }
  };

  const clampPan = (x: number, y: number, zoom: number) => {
    const stage = stageRef.current;
    if (!stage || zoom <= 1.01) return { x: 0, y: 0 };
    const maxX = (stage.clientWidth * (zoom - 1)) * 0.45;
    const maxY = (stage.clientHeight * (zoom - 1)) * 0.45;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const setZoom = useCallback(
    (nextZoom: number) => {
      const clamped = Math.max(1, Math.min(2.6, Math.round(nextZoom * 100) / 100));
      zoomRef.current = clamped;
      panRef.current = clampPan(panRef.current.x, panRef.current.y, clamped);
      setZoomUi(clamped);
      drawFrame();
    },
    [drawFrame],
  );

  const stepFrame = useCallback(
    (delta: number) => {
      markInteracted();
      setAutoSpin(false);
      if (hasSequence) {
        velColRef.current = 0;
        colFloatRef.current += (reverseDirection ? -delta : delta);
        drawFrame();
      } else {
        targetYawTiltRef.current = Math.max(-18, Math.min(18, targetYawTiltRef.current + delta * 6));
      }
    },
    [drawFrame, hasSequence, reverseDirection],
  );

  const resetView = useCallback(() => {
    setAutoSpin(false);
    velColRef.current = 0;
    colFloatRef.current = 0;
    rowFloatRef.current = 0;
    targetPitchRef.current = 0;
    targetYawTiltRef.current = 0;
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomUi(1);
    drawFrame();
  }, [drawFrame]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside nested iframes
    }
  };

  // Pointer drag + pinch zoom handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    markInteracted();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      pinchStartDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartZoomRef.current = zoomRef.current;
      isDraggingRef.current = false;
      return;
    }

    isDraggingRef.current = true;
    velColRef.current = 0;
    if (autoSpinRef.current) {
      setAutoSpin(false);
    }
    lastPointerRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Pinch-to-zoom on touch devices
    if (activePointersRef.current.size === 2 && pinchStartDistRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scale = dist / Math.max(10, pinchStartDistRef.current);
      setZoom(pinchStartZoomRef.current * scale);
      return;
    }

    if (!isDraggingRef.current) return;

    const now = performance.now();
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    const dt = Math.max(8, now - lastPointerRef.current.time);
    lastPointerRef.current = { x: e.clientX, y: e.clientY, time: now };

    const stageW = Math.max(240, stageRef.current?.clientWidth || 640);
    const stageH = Math.max(200, stageRef.current?.clientHeight || 420);

    // If zoomed in significantly and holding Shift (or middle pan), allow panning, otherwise rotate smoothly
    if (zoomRef.current > 1.25 && e.shiftKey) {
      panRef.current = clampPan(panRef.current.x + dx, panRef.current.y + dy, zoomRef.current);
      drawFrame();
      return;
    }

    if (hasSequence) {
      // One full drag across ~85% of stage width completes a full 360° orbit
      const colsPerPixel = cols / (stageW * 0.85);
      const dir = reverseDirection ? -1 : 1;
      const deltaCols = dx * colsPerPixel * dir;
      colFloatRef.current += deltaCols;
      velColRef.current = (deltaCols / dt) * 16.6;

      if (safeRows > 1) {
        // Multi-row dome sequence: vertical drag steps elevation rows
        const rowsPerPixel = (safeRows - 1) / (stageH * 0.65);
        rowFloatRef.current = Math.max(
          0,
          Math.min(safeRows - 1, rowFloatRef.current - dy * rowsPerPixel),
        );
      } else {
        // Single-row 360° sequence: vertical drag gives smooth 3D perspective tilt in any direction
        targetPitchRef.current = Math.max(
          -16,
          Math.min(16, targetPitchRef.current - dy * 0.085),
        );
      }
      drawFrame();
    } else {
      // Single-image fallback: smooth free-direction 3D perspective tilt
      targetYawTiltRef.current = Math.max(
        -18,
        Math.min(18, targetYawTiltRef.current + dx * 0.09),
      );
      targetPitchRef.current = Math.max(
        -14,
        Math.min(14, targetPitchRef.current - dy * 0.08),
      );
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      isDraggingRef.current = false;
      // Gently return vertical tilt toward neutral only if slightly tilted, or keep user's angle
      if (!hasSequence) {
        targetPitchRef.current *= 0.45;
        targetYawTiltRef.current *= 0.45;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepFrame(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepFrame(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      markInteracted();
      if (safeRows > 1) {
        rowFloatRef.current = Math.min(safeRows - 1, rowFloatRef.current + 1);
        drawFrame();
      } else {
        targetPitchRef.current = Math.min(16, targetPitchRef.current + 4);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      markInteracted();
      if (safeRows > 1) {
        rowFloatRef.current = Math.max(0, rowFloatRef.current - 1);
        drawFrame();
      } else {
        targetPitchRef.current = Math.max(-16, targetPitchRef.current - 4);
      }
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setZoom(zoomRef.current + 0.25);
    } else if (e.key === '-') {
      e.preventDefault();
      setZoom(zoomRef.current - 0.25);
    }
  };

  const loadingPct =
    hasSequence && totalFrames > 0
      ? Math.min(100, Math.round((loadedCount / totalFrames) * 100))
      : 100;

  return (
    <div
      ref={containerRef}
      className={`relative w-full select-none overflow-hidden bg-gradient-to-b from-[#F8F9FB] via-[#F2F4F7] to-[#E6EAEF] ${
        isFullscreen ? 'flex h-screen flex-col justify-center' : 'border border-slate-200/80'
      }`}
    >
      {/* Interactive Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-label={`${vehicleName} 360 degree exterior view`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onDoubleClick={() => {
          markInteracted();
          setZoom(zoomRef.current > 1.1 ? 1 : 1.75);
        }}
        onKeyDown={handleKeyDown}
        className={`relative w-full touch-none cursor-grab active:cursor-grabbing focus:outline-none ${
          isFullscreen
            ? 'h-full'
            : compact
              ? 'h-[240px] sm:h-[300px]'
              : 'h-[290px] sm:h-[430px] md:h-[490px]'
        }`}
        style={{ perspective: '1200px' }}
      >
        {/* Subtle studio floor reflection / shadow responding to pitch */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-[10%] h-10 w-[72%] -translate-x-1/2 rounded-[100%] bg-[#05141F]/12 blur-2xl transition-transform duration-150"
          style={{
            transform: `translate(-50%, ${Math.round(tiltTransform.rx * 0.6)}px) scale(${
              1 - Math.abs(tiltTransform.rx) * 0.008
            })`,
          }}
        />

        {/* DPR-Scaled Zero-Flicker Canvas wrapped in smooth 3D perspective container */}
        <div
          className="h-full w-full will-change-transform"
          style={{
            transform:
              tiltTransform.rx !== 0 || tiltTransform.ry !== 0
                ? `rotateX(${tiltTransform.rx}deg) rotateY(${tiltTransform.ry}deg)`
                : undefined,
            transformStyle: 'preserve-3d',
          }}
        >
          <canvas
            ref={canvasRef}
            className="block h-full w-full"
            aria-hidden="true"
          />
        </div>

        {/* Subtle progressive preload bar while multi-frame set finishes caching */}
        {hasSequence && loadingPct < 100 && (
          <div className="pointer-events-none absolute left-0 right-0 top-0 h-[2px] bg-slate-200/70">
            <div
              className="h-full bg-[#05141F] transition-all duration-200"
              style={{ width: `${loadingPct}%` }}
            />
          </div>
        )}

        {/* Minimal centered 360° orbital cue that gently disappears once user interacts */}
        {!hasInteracted && firstFrameReady && (
          <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 sm:bottom-16">
            <div className="flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#05141F] shadow-sm backdrop-blur-sm border border-slate-200/80">
              <ChevronLeft className="h-3.5 w-3.5 opacity-60" />
              <span>360°</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            </div>
          </div>
        )}
      </div>

      {/* Minimal Kia-style Floating Icon Controls */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 sm:bottom-4 sm:left-5 sm:right-5">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 p-1 shadow-sm backdrop-blur-sm">
          <button
            type="button"
            onClick={() => stepFrame(-1)}
            aria-label="Rotate left"
            title="Rotate left"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#05141F] transition hover:bg-slate-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {hasSequence && (
            <button
              type="button"
              onClick={() => {
                markInteracted();
                setAutoSpin((p) => !p);
              }}
              aria-label={autoSpin ? 'Pause rotation' : 'Auto rotate'}
              title={autoSpin ? 'Pause rotation' : 'Auto rotate'}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                autoSpin
                  ? 'bg-[#05141F] text-white'
                  : 'text-[#05141F] hover:bg-slate-100'
              }`}
            >
              {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => stepFrame(1)}
            aria-label="Rotate right"
            title="Rotate right"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#05141F] transition hover:bg-slate-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 p-1 shadow-sm backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setZoom(zoomRef.current - 0.25)}
            disabled={zoomUi <= 1}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#05141F] transition hover:bg-slate-100 disabled:opacity-35"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(zoomRef.current + 0.25)}
            disabled={zoomUi >= 2.6}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#05141F] transition hover:bg-slate-100 disabled:opacity-35"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset view"
            title="Reset view"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#05141F] transition hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {!compact && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full text-[#05141F] transition hover:bg-slate-100"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
