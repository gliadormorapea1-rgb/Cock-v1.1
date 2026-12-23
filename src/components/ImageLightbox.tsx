import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ImageLightbox: React.FC = () => {
  const { lightbox, closeLightbox, setLightboxIndex } = useApp();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [lightbox?.index, lightbox?.images]);

  useEffect(() => {
    if (!lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') setLightboxIndex(lightbox.index + 1);
      else if (e.key === 'ArrowRight') setLightboxIndex(lightbox.index - 1);
      else if (e.key === '+' || e.key === '=') setScale((s) => Math.min(4, +(s + 0.35).toFixed(2)));
      else if (e.key === '-') setScale((s) => Math.max(0.75, +(s - 0.35).toFixed(2)));
      else if (e.key === '0') {
        setScale(1);
        setOffset({ x: 0, y: 0 });
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightbox, closeLightbox, setLightboxIndex]);

  if (!lightbox || lightbox.images.length === 0) return null;
  const current = lightbox.images[lightbox.index];
  const hasMany = lightbox.images.length > 1;

  const zoomIn = () => setScale((s) => Math.min(4, +(s + 0.4).toFixed(2)));
  const zoomOut = () =>
    setScale((s) => {
      const next = Math.max(1, +(s - 0.4).toFixed(2));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  const resetZoom = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleWheel: React.WheelEventHandler = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setScale((s) => {
      const next = Math.min(4, Math.max(1, +(s + delta).toFixed(2)));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown: React.PointerEventHandler = (e) => {
    if (scale <= 1) return;
    if ((e.target as HTMLElement).closest('button, a')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove: React.PointerEventHandler = (e) => {
    if (!dragRef.current.active) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.sx),
      y: dragRef.current.oy + (e.clientY - dragRef.current.sy),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="عارض الصور المكبرة"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeLightbox();
      }}
    >
      <div className="lightbox-header">
        <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
          صورة {lightbox.index + 1} من {lightbox.images.length}
        </span>

        <div className="lightbox-controls">
          <button type="button" className="lb-btn" onClick={zoomOut} title="تصغير">
            <ZoomOut size={17} />
          </button>
          <span style={{ fontSize: '0.8rem', minWidth: 44, textAlign: 'center', fontWeight: 700 }}>
            {Math.round(scale * 100)}%
          </span>
          <button type="button" className="lb-btn" onClick={zoomIn} title="تكبير">
            <ZoomIn size={17} />
          </button>
          <button type="button" className="lb-btn" onClick={resetZoom} title="إعادة الحجم">
            <RotateCcw size={16} />
          </button>
          <a
            href={current.src}
            download={`${current.id}.webp`}
            className="lb-btn"
            title="تحميل الصورة"
          >
            <Download size={16} />
          </a>
          <button type="button" className="lb-btn" onClick={closeLightbox} title="إغلاق (Esc)">
            <X size={18} />
          </button>
        </div>
      </div>

      <div
        className="lightbox-stage"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeLightbox();
        }}
      >
        {hasMany && (
          <button
            type="button"
            className="lb-nav-btn prev"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(lightbox.index - 1);
            }}
            aria-label="الصورة السابقة"
          >
            <ChevronRight size={24} />
          </button>
        )}

        <img
          src={current.src}
          alt={current.caption}
          draggable={false}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (scale > 1) resetZoom();
            else setScale(2.1);
          }}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            cursor: scale > 1 ? 'grab' : 'zoom-in',
          }}
        />

        {hasMany && (
          <button
            type="button"
            className="lb-nav-btn next"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(lightbox.index + 1);
            }}
            aria-label="الصورة التالية"
          >
            <ChevronLeft size={24} />
          </button>
        )}
      </div>

      <div className="lightbox-footer">
        <div style={{ fontWeight: 700 }}>{current.caption}</div>
        <div style={{ fontSize: '0.75rem', opacity: 0.72, marginTop: 4 }}>
          {current.width} × {current.height} بكسل • انقر مرتين أو استخدم عجلة الفأرة للتكبير والتصغير
        </div>
      </div>
    </div>
  );
};
