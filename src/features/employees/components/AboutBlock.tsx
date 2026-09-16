import { SectionSubheading } from './ProfileShared';

export function AboutBlock({
  title,
  body,
  emptyMessage = 'No Information provided.',
}: {
  title: string;
  body?: string;
  emptyMessage?: string;
}) {
  return (
    <div>
      <SectionSubheading>{title}</SectionSubheading>
      <p className="text-sm leading-relaxed text-surface-600">
        {body?.trim() ? body : emptyMessage}
      </p>
    </div>
  );
}
