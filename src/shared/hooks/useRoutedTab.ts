import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

/** Top-level page tabs synced to `/base/:tab` path segments (survives refresh). */
export function usePathTab({
  basePath,
  validIds,
  defaultId,
  paramKey = 'tab',
}: {
  basePath: string;
  validIds: readonly string[];
  defaultId: string;
  paramKey?: string;
}) {
  const params = useParams();
  const navigate = useNavigate();
  const raw = params[paramKey];

  const tab = useMemo(() => {
    if (raw && validIds.includes(raw)) return raw;
    return defaultId;
  }, [raw, validIds, defaultId]);

  useEffect(() => {
    if (!raw || !validIds.includes(raw)) {
      navigate(`${basePath}/${defaultId}`, { replace: true });
    }
  }, [raw, validIds, defaultId, basePath, navigate]);

  const setTab = useCallback(
    (next: string) => {
      const id = validIds.includes(next) ? next : defaultId;
      navigate(`${basePath}/${id}`);
    },
    [navigate, basePath, validIds, defaultId],
  );

  return [tab, setTab] as const;
}

/** Nested / secondary tabs synced to `?key=` query (survives refresh). */
export function useQueryTab(
  key: string,
  validIds: readonly string[],
  defaultId: string,
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get(key);

  const tab = useMemo(() => {
    if (raw && validIds.includes(raw)) return raw;
    return defaultId;
  }, [raw, validIds, defaultId]);

  const setTab = useCallback(
    (next: string) => {
      const id = validIds.includes(next) ? next : defaultId;
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (id === defaultId) p.delete(key);
          else p.set(key, id);
          return p;
        },
        { replace: true },
      );
    },
    [setSearchParams, key, validIds, defaultId],
  );

  return [tab, setTab] as const;
}

/** Read/write a free-form query string value (e.g. pay group id). */
export function useQueryParam(key: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get(key) || '';

  const setValue = useCallback(
    (next: string | null) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (!next) p.delete(key);
          else p.set(key, next);
          return p;
        },
        { replace: true },
      );
    },
    [setSearchParams, key],
  );

  return [value, setValue] as const;
}
