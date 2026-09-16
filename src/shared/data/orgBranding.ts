import { organizations } from './organization';

export type OrgLogoMode = 'light' | 'dark';
export type OrgLogoVariant = 'mark' | 'full';

const LOGO_KEY_PREFIX = 'hrms-org-logo-';
const LEGACY_LOGO_KEY_PREFIX = 'hrms-org-logo-';
const LOGO_VERSION = 2;

/**
 * Seeded logos live at /logos/<slug>.png where slug is derived from the
 * organization name, so adding a tenant needs no change here.
 */
function orgLogoSlug(organizationId: string): string | null {
  const org = organizations.find((o) => o.id === organizationId);
  const source = org?.name ?? '';
  const slug = source.toLowerCase().replace(/[^a-z0-9]/g, '');
  return slug || null;
}

function logoStorageKey(organizationId: string, mode: OrgLogoMode) {
  return `${LOGO_KEY_PREFIX}${mode}-${organizationId}`;
}

function legacyLogoKey(organizationId: string) {
  return `${LEGACY_LOGO_KEY_PREFIX}${organizationId}`;
}

function notifyLogoUpdated() {
  window.dispatchEvent(new Event('hrms-org-logo-updated'));
}

function getDefaultOrgLogo(organizationId: string, _variant: OrgLogoVariant): string | null {
  const slug = orgLogoSlug(organizationId);
  return slug ? `/logos/${slug}.png?v=${LOGO_VERSION}` : null;
}

export function getOrgLogoUrl(
  organizationId: string,
  mode: OrgLogoMode = 'light',
  variant: OrgLogoVariant = 'full',
): string | null {
  if (variant === 'full') {
    try {
      const themed = localStorage.getItem(logoStorageKey(organizationId, mode));
      if (themed) return themed;
      // Backward compat: old single logo applies to both until replaced
      const legacy = localStorage.getItem(legacyLogoKey(organizationId));
      if (legacy) return legacy;
    } catch {
      /* ignore */
    }
  }
  return getDefaultOrgLogo(organizationId, variant);
}

/** True only if a logo was uploaded for this exact mode (not legacy fallback). */
export function hasOrgLogoForMode(organizationId: string, mode: OrgLogoMode): boolean {
  try {
    return Boolean(localStorage.getItem(logoStorageKey(organizationId, mode)));
  } catch {
    return false;
  }
}

/** Logo for the current color mode (dark class on <html>). */
export function getActiveOrgLogoUrl(
  organizationId: string,
  variant: OrgLogoVariant = 'full',
): string | null {
  const mode: OrgLogoMode = document.documentElement.classList.contains('dark')
    ? 'dark'
    : 'light';
  const preferred = getOrgLogoUrl(organizationId, mode, variant);
  if (preferred) return preferred;
  // Fall back to the other mode so navbar is never empty if only one was uploaded
  return getOrgLogoUrl(organizationId, mode === 'dark' ? 'light' : 'dark', variant);
}

export function setOrgLogoUrl(
  organizationId: string,
  dataUrl: string,
  mode: OrgLogoMode = 'light',
) {
  try {
    localStorage.setItem(logoStorageKey(organizationId, mode), dataUrl);
    // Clear legacy key when light logo is set so theme pairs stay clear
    if (mode === 'light') {
      localStorage.removeItem(legacyLogoKey(organizationId));
    }
    notifyLogoUpdated();
  } catch {
    /* ignore */
  }
}

export function clearOrgLogoUrl(organizationId: string, mode?: OrgLogoMode) {
  try {
    if (mode) {
      localStorage.removeItem(logoStorageKey(organizationId, mode));
    } else {
      localStorage.removeItem(logoStorageKey(organizationId, 'light'));
      localStorage.removeItem(logoStorageKey(organizationId, 'dark'));
      localStorage.removeItem(legacyLogoKey(organizationId));
    }
    notifyLogoUpdated();
  } catch {
    /* ignore */
  }
}
