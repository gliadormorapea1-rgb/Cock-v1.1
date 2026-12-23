import React from 'react';
import type { CategoryKey } from '../types/encyclopedia';
import { CATEGORY_META } from '../utils/arabic';

interface Props {
  category: CategoryKey;
  short?: boolean;
}

export const CategoryBadge: React.FC<Props> = ({ category, short = true }) => {
  const meta = CATEGORY_META[category] ?? CATEGORY_META.core;
  return <span className={`cat-badge ${meta.className}`}>{short ? meta.shortLabel : meta.label}</span>;
};
