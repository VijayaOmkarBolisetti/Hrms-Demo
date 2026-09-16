import { Tooltip } from '@/components/ui';
import { cn } from '@/shared/utils/cn';

export function SkillChip({
  name,
  level,
  className,
}: {
  name: string;
  level: string;
  className?: string;
}) {
  return (
    <Tooltip content={level}>
      <span
        className={cn(
          'inline-flex cursor-default rounded-full bg-surface-100 px-3 py-1 text-xs font-semibold text-surface-800 transition hover:bg-surface-200',
          className,
        )}
      >
        {name}
      </span>
    </Tooltip>
  );
}
