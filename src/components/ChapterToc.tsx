import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ListTree } from 'lucide-react';
import type { TocItem } from '../types/encyclopedia';

interface Props {
  toc: TocItem[];
  activeId: string;
  onJump: (id: string) => void;
  variant: 'mobile' | 'desktop';
}

export const ChapterToc: React.FC<Props> = ({ toc, activeId, onJump, variant }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (toc.length < 2) return null;

  if (variant === 'mobile') {
    return (
      <div className="mobile-toc-toggle">
        <button
          type="button"
          className="btn-outline"
          style={{ width: '100%', justifyContent: 'space-between' }}
          onClick={() => setMobileOpen((p) => !p)}
          aria-expanded={mobileOpen}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <ListTree size={17} />
            <span>فهرس محتويات هذا الفصل ({toc.length})</span>
          </span>
          {mobileOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </button>

        {mobileOpen && (
          <div
            style={{
              marginTop: 8,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: 12,
              maxHeight: 280,
              overflowY: 'auto',
            }}
          >
            <ul className="toc-list">
              {toc.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`toc-link lvl-${item.level} ${activeId === item.id ? 'active' : ''}`}
                    onClick={() => {
                      onJump(item.id);
                      setMobileOpen(false);
                    }}
                  >
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <aside className="chapter-toc-desktop chapter-toc-sticky" aria-label="فهرس الفصل">
      <h3 className="toc-heading">
        <ListTree size={17} color="var(--primary)" />
        <span>محتويات الفصل</span>
      </h3>
      <ul className="toc-list">
        {toc.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={`toc-link lvl-${item.level} ${activeId === item.id ? 'active' : ''}`}
              onClick={() => onJump(item.id)}
            >
              {item.text}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
};
