import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatNumber } from '../utils/arabic';

export const Footer: React.FC = () => {
  const { manifest } = useApp();
  return <footer className="app-footer">
    <div className="footer-inner">
      <div>
        <strong style={{color:'var(--text)'}}>Cock · منصة الصحة والإدارة والإنتاج</strong>
        <div style={{marginTop:4}}>مساحة منظمة للدواجن والإنتاج الحيواني، مع أدوات ومراجع مستقلة لكل مجال.</div>
        {manifest && <div style={{marginTop:4,fontSize:'.8rem'}}>موسوعة الدواجن: {formatNumber(manifest.stats.parts)} أبواب · {formatNumber(manifest.stats.chapters)} فصلاً · {formatNumber(manifest.stats.uniqueImages)} صورة علمية</div>}
      </div>
      <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
        <Link to="/">الرئيسية</Link><Link to="/poultry">الدواجن</Link><Link to="/livestock">الإنتاج الحيواني</Link>
        <Link to="/library">المراجع</Link><Link to="/search">البحث</Link><Link to="/favorites">المفضلة</Link>
      </div>
    </div>
  </footer>;
};
