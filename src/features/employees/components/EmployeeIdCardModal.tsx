import { useEffect, useMemo, useRef, useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import { Button } from '@/components/ui';
import { OrganizationLogo } from '@/components/navigation/OrganizationLogo';
import { getEmployeeIdCardData } from '@/shared/data/employeeIdCard';
import type { Employee } from '@/shared/types';

function IdCardField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 text-[11px] leading-snug">
      <span className="shrink-0 text-surface-500">{label}</span>
      <span className="text-right font-semibold text-surface-800">{value}</span>
    </div>
  );
}

function IdCardAvatar({ src, initials }: { src?: string; initials: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(src?.trim()) && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [src]);

  return (
    <div className="mx-auto flex h-[88px] w-[88px] items-center justify-center overflow-hidden rounded-full border-4 border-white/90 bg-white shadow-md">
      {showImage ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="font-display text-2xl font-bold text-surface-800">{initials}</span>
      )}
    </div>
  );
}

function IdCardFront({ data }: { data: ReturnType<typeof getEmployeeIdCardData> }) {
  return (
    <div className="flex min-h-[420px] flex-col">
      <div className="relative bg-gradient-to-r from-[#e85d6f] via-[#ef7b52] to-[#f5a623] px-5 pb-10 pt-8 text-center text-white">
        <IdCardAvatar src={data.avatar} initials={data.initials} />
        <h3 className="mt-4 font-display text-sm font-bold leading-tight tracking-wide">{data.name}</h3>
        <p className="mt-1 text-xs text-white/90">{data.designation}</p>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 py-5">
        <IdCardField label="Employee Number" value={data.employeeNumber} />
        <IdCardField label="Phone Number" value={data.phone} />
        <IdCardField label="Email" value={data.email} />
        <IdCardField label="Blood Group" value={data.bloodGroup} />

        <div className="mt-auto flex justify-center pt-4">
          <OrganizationLogo
            organizationId={data.organizationId}
            name={data.organizationName}
            code={data.organizationCode}
            variant="full"
            className="justify-center"
          />
        </div>
      </div>
    </div>
  );
}

function IdCardBack({ data }: { data: ReturnType<typeof getEmployeeIdCardData> }) {
  return (
    <div className="flex min-h-[420px] flex-col px-5 py-6">
      <div className="text-center">
        <h3 className="font-display text-[11px] font-bold leading-snug tracking-wide text-surface-900">
          {data.organizationHeaderName}
        </h3>
        {data.branchName !== 'Not Available' && (
          <p className="mt-1 text-[10px] font-semibold text-surface-600">{data.branchName}</p>
        )}
        <p className="mt-2 text-[10px] leading-relaxed text-surface-500">{data.organizationAddress}</p>
      </div>

      <div className="mt-5 space-y-2.5 rounded-xl bg-surface-50 px-4 py-4">
        <IdCardField label="Organization Name" value={data.organizationLegalName} />
        <IdCardField label="Date Of Joining" value={data.dateOfJoining} />
        <IdCardField label="Date Of Birth" value={data.dateOfBirth} />
      </div>

      <div className="mt-auto space-y-2 pt-6 text-[11px] text-surface-600">
        <p className="flex items-center justify-center gap-2">
          <EmailOutlinedIcon className="!text-[15px] text-surface-400" />
          {data.contactEmail}
        </p>
        <p className="flex items-center justify-center gap-2">
          <LanguageOutlinedIcon className="!text-[15px] text-surface-400" />
          {data.website}
        </p>
      </div>
    </div>
  );
}

export function EmployeeIdCardModal({
  open,
  employee,
  onClose,
}: {
  open: boolean;
  employee: Employee;
  onClose: () => void;
}) {
  const [showBack, setShowBack] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const data = useMemo(() => getEmployeeIdCardData(employee), [employee]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) setShowBack(false);
  }, [open]);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `${employee.employeeId}-id-card.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-3 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-surface-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-modal)]">
        <div className="flex items-center justify-end gap-1 px-3 pt-3">
          <button
            type="button"
            onClick={() => setShowBack((v) => !v)}
            className="rounded-lg p-1.5 text-surface-400 transition hover:bg-surface-100 hover:text-surface-700"
            aria-label={showBack ? 'Show front of ID card' : 'Show back of ID card'}
          >
            <SwapHorizOutlinedIcon className="!text-[20px]" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-surface-400 transition hover:bg-surface-100 hover:text-surface-700"
            aria-label="Close"
          >
            <CloseIcon className="!text-[20px]" />
          </button>
        </div>

        <div className="px-5 pb-5">
          <div className="relative mx-auto max-w-[300px]">
            <div
              ref={cardRef}
              className="overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.12)]"
            >
              {showBack ? <IdCardBack data={data} /> : <IdCardFront data={data} />}
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            fullWidth
            className="mt-5 !bg-[#e85d6f] hover:!bg-[#d94f61]"
            leftIcon={<DownloadOutlinedIcon className="!text-[18px]" />}
            loading={downloading}
            onClick={handleDownload}
          >
            Download ID
          </Button>
        </div>
      </div>
    </div>
  );
}
