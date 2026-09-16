import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Button, Modal } from '@/components/ui';
import type { Announcement } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';

function extractHashtags(text: string): string[] {
  const matches = text.match(/#[\w]+/g);
  return matches ? [...new Set(matches)] : [];
}

function bodyWithoutHashtags(text: string): string {
  return text.replace(/#[\w]+/g, '').replace(/\s{2,}/g, ' ').trim();
}

export function AnnouncementDetailModal({
  open,
  announcement,
  onClose,
}: {
  open: boolean;
  announcement: Announcement | null;
  onClose: () => void;
}) {
  if (!announcement) return null;

  const hashtags = extractHashtags(announcement.body);
  const bodyText = bodyWithoutHashtags(announcement.body) || announcement.body;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Announcement"
      size="lg"
      compact
      bodyClassName="!p-4"
      footerClassName="justify-between"
      footer={
        <>
          <span className="text-sm text-surface-500">{formatDate(announcement.date)}</span>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="mx-auto w-full max-w-[220px] shrink-0 sm:mx-0">
          {announcement.image ? (
            <img
              src={announcement.image}
              alt=""
              className="aspect-square w-full rounded-xl object-cover"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-surface-100 text-brand-600">
              <CampaignOutlinedIcon className="!text-[40px]" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="font-display text-base font-bold uppercase tracking-wide text-surface-900">
            {announcement.title}
          </h3>
          <p className="text-sm leading-relaxed text-surface-700">{bodyText}</p>
          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-x-2 gap-y-1 pt-1">
              {hashtags.map((tag) => (
                <span key={tag} className="text-xs font-medium text-brand-700">
                  {tag}
                </span>
              ))}
            </div>
          )}
          {announcement.link && (
            <a
              href={announcement.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              Visit link <OpenInNewIcon className="!text-[14px]" />
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}
