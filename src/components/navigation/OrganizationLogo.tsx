import { useEffect, useState } from 'react';
import {
  getActiveOrgLogoUrl,
  getOrgLogoUrl,
  type OrgLogoMode,
  type OrgLogoVariant,
} from '@/shared/data/orgBranding';
import { cn } from '@/shared/utils/cn';

const variantStyles: Record<OrgLogoVariant, string> = {
  mark: 'h-8 w-auto max-w-[44px] object-contain object-left',
  full: 'h-9 w-auto max-w-[220px] object-contain object-left',
};

export function OrganizationLogo({
  organizationId,
  name,
  code,
  className,
  variant = 'full',
  /** Preview a specific logo slot (settings). Default = active color mode. */
  previewMode,
}: {
  organizationId: string;
  name: string;
  code: string;
  className?: string;
  variant?: OrgLogoVariant;
  previewMode?: OrgLogoMode;
}) {
  const resolve = () =>
    previewMode
      ? getOrgLogoUrl(organizationId, previewMode, variant)
      : getActiveOrgLogoUrl(organizationId, variant);

  const [logoUrl, setLogoUrl] = useState<string | null>(() => resolve());
  const [themeTick, setThemeTick] = useState(0);

  useEffect(() => {
    const sync = () => setLogoUrl(resolve());
    const onTheme = () => {
      setThemeTick((n) => n + 1);
      sync();
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('hrms-org-logo-updated', sync);
    window.addEventListener('hrms-brand-theme-updated', onTheme);
    window.addEventListener('hrms-color-mode-updated', onTheme);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('hrms-org-logo-updated', sync);
      window.removeEventListener('hrms-brand-theme-updated', onTheme);
      window.removeEventListener('hrms-color-mode-updated', onTheme);
    };
  }, [organizationId, previewMode, variant]);

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={cn(variantStyles[variant], className)}
      />
    );
  }

  if (variant === 'mark') {
    return (
      <div key={themeTick} className={cn('flex items-center', className)}>
        <span className="org-logo-mark flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold shadow-sm">
          {code.slice(0, 1)}
        </span>
      </div>
    );
  }

  return (
    <div key={themeTick} className={cn('flex items-center gap-2', className)}>
      <span className="org-logo-mark flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold shadow-sm">
        {code.slice(0, 1)}
      </span>
      <span className="org-logo-name font-display text-[1.2rem] font-semibold lowercase tracking-tight">
        {name.toLowerCase()}
      </span>
    </div>
  );
}
