import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import type { Announcement } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { AnnouncementDetailModal } from './AnnouncementDetailModal';

const PAGE_SIZE = 4;

export function AnnouncementsPanel({
  items,
  canAnnounce,
  canEditItem,
  onCreate,
  onEdit,
  onDelete,
}: {
  items: Announcement[];
  canAnnounce: boolean;
  canEditItem: (a: Announcement) => boolean;
  onCreate: () => void;
  onEdit: (a: Announcement) => void;
  onDelete: (id: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const [detail, setDetail] = useState<Announcement | null>(null);

  const shown = showAll ? items : items.slice(0, PAGE_SIZE);

  return (
    <>
      <div>
        <div className="mb-3 flex h-8 items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-surface-900">Announcements</h2>
          {canAnnounce && (
            <button
              type="button"
              onClick={onCreate}
              className="inline-flex h-7 items-center justify-center gap-0.5 rounded-md px-2.5 text-[11px] font-semibold leading-none text-white transition active:scale-[0.97] bg-brand-500 hover:bg-brand-800"
            >
              <AddIcon className="!text-[13px]" />
              Create
            </button>
          )}
        </div>

        <div className="space-y-3">
          {items.length === 0 && (
            <p className="py-8 text-center text-sm text-surface-500">
              No announcements in your scope yet.
            </p>
          )}
          {shown.map((a) => (
            <article
              key={a.id}
              role="button"
              tabIndex={0}
              onClick={() => setDetail(a)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setDetail(a);
                }
              }}
              className="dashboard-announcement-card group relative min-h-[128px] cursor-pointer rounded-lg border p-4 shadow-sm transition-all hover:shadow-md"
            >
              {canEditItem(a) && (
                <div
                  className="absolute right-3 top-3 flex gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onEdit(a)}
                    className="rounded-md p-1 text-brand-600 hover:bg-brand-500/15 dark:text-brand-300"
                    title="Edit"
                  >
                    <EditOutlinedIcon className="!text-[16px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(a.id)}
                    className="rounded-md p-1 text-danger-600 hover:bg-danger-50"
                    title="Delete"
                  >
                    <DeleteOutlineIcon className="!text-[16px]" />
                  </button>
                </div>
              )}

              <div className="flex gap-4 pr-14">
                {a.image ? (
                  <img
                    src={a.image}
                    alt=""
                    className="h-24 w-28 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-28 shrink-0 items-center justify-center rounded-lg border border-brand-500/25 bg-brand-500/10 text-brand-600 dark:text-brand-300">
                    <span className="text-xs font-semibold">News</span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-surface-900">
                    {a.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-surface-500">
                    {a.body}
                  </p>
                  <p className="mt-2 text-[11px] text-surface-400">{formatDate(a.date)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    {a.link ? (
                      <a
                        href={a.link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-300"
                      >
                        Visit link <OpenInNewIcon className="!text-[13px]" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-brand-300">
                        <AttachFileOutlinedIcon className="!text-[14px]" />
                        Attachment
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
          {items.length > PAGE_SIZE && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="w-full rounded-xl py-2 text-center text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
            >
              {showAll ? 'Show less' : `View more (${items.length - PAGE_SIZE} more)`}
            </button>
          )}
        </div>
      </div>

      <AnnouncementDetailModal
        open={!!detail}
        announcement={detail}
        onClose={() => setDetail(null)}
      />
    </>
  );
}
