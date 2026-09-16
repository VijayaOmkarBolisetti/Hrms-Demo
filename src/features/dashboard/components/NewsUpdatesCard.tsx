import { useState } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import type { DashboardNewsItem } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';

export function NewsUpdatesCard({ items }: { items: DashboardNewsItem[] }) {
  const [index, setIndex] = useState(0);
  const news = items[index] ?? items[0];

  if (!news) return null;

  return (
    <div>
      <h2 className="mb-3 flex h-8 items-center font-display text-lg font-semibold text-surface-900">
        News & Updates
      </h2>

      <div className="overflow-hidden rounded-xl border border-surface-200/70 bg-white shadow-sm">
        {news.image && (
          <div className="relative">
            <img src={news.image} alt="" className="h-40 w-full object-cover" />
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1 text-surface-600 shadow-sm hover:bg-white"
              aria-label="Previous news"
            >
              <ChevronLeftIcon className="!text-[20px]" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % items.length)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1 text-surface-600 shadow-sm hover:bg-white"
              aria-label="Next news"
            >
              <ChevronRightIcon className="!text-[20px]" />
            </button>
          </div>
        )}
        <div className="px-4 py-3">
          <p className="text-xs font-semibold text-brand-700">{news.source}</p>
          <h3 className="mt-1 line-clamp-2 font-display text-sm font-semibold leading-snug text-surface-900">
            {news.title}
          </h3>
          <p className="mt-2 text-[11px] text-surface-400">{formatDate(news.date)}</p>
        </div>
      </div>
    </div>
  );
}
