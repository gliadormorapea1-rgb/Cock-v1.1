import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatNumber } from '../utils/arabic';

export const Footer: React.FC = () => {
  const { manifest } = useApp();

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <div>
          <strong style={{ color: 'var(--text)' }}>
            الموسوعة العلمية الشاملة في صحة وأمراض الدواجن
          </strong>
          {manifest && (
            <div style={{ marginTop: 4 }}>
              تضم {formatNumber(manifest.stats.parts)} أبواب • {formatNumber(manifest.stats.chapters)} فصلاً •{' '}
              {formatNumber(manifest.stats.uniqueImages)} صورة علمية • {formatNumber(manifest.stats.tables)} جدولاً علمياً
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Link to="/">الرئيسية</Link>
          <Link to="/archive">الأرشيف المفرّغ</Link>
          <Link to="/library">مكتبة الـ PDF</Link>
          <Link to="/search">البحث الشامل</Link>
          <Link to="/favorites">المفضلة</Link>
        </div>
      </div>
    </footer>
  );
};
