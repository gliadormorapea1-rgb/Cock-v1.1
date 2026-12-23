import React, { useState } from 'react';
import { Check, Copy, Table2 } from 'lucide-react';
import type { TableBlock } from '../types/encyclopedia';
import { formatNumber } from '../utils/arabic';

interface Props {
  table: TableBlock;
}

export const ChapterTable: React.FC<Props> = ({ table }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const lines = [
      table.headers.join('\t'),
      ...table.rows.map((r) => r.join('\t')),
    ].join('\n');
    navigator.clipboard?.writeText(lines).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div id={table.id} className="table-block-wrap">
      <div className="table-toolbar">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Table2 size={15} color="var(--primary)" />
          جدول علمي • {formatNumber(table.rows.length)} صفوف × {formatNumber(table.headers.length)} أعمدة
        </span>
        <button type="button" className="table-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={13} color="var(--accent)" /> : <Copy size={13} />}
          <span>{copied ? 'تم النسخ' : 'نسخ الجدول'}</span>
        </button>
      </div>
      <div className="table-scroll">
        <table className="sci-table">
          {table.headers.length > 0 && (
            <thead>
              <tr>
                {table.headers.map((h, i) => (
                  <th key={i}>{h || '—'}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx}>{cell || '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
