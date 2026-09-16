import { useEffect, useRef, useState } from 'react';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import { Avatar } from '@/components/ui';
import { useSession } from '@/shared/data';
import type { Employee } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';
import { EmployeeIdCardModal } from './EmployeeIdCardModal';
import { RoleAccessModal } from './RoleAccessModal';

function HeaderField({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  const display = value?.trim() ? value : '—';
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-surface-400">{label}</p>
      <p
        className={`mt-1 truncate text-sm font-semibold text-surface-800 ${
          display === '—' ? 'font-medium text-surface-400' : ''
        }`}
        title={display}
      >
        {display}
      </p>
    </div>
  );
}

export function EmployeeProfileHeader({ employee }: { employee: Employee }) {
  const { session } = useSession();
  const name = fullName(employee.firstName, employee.lastName);
  const [menuOpen, setMenuOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canManageAccess =
    session.isOrgAdmin ||
    session.isBranchAdmin ||
    session.isSuperAdmin ||
    session.role === 'hr';

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);

  return (
    <div className="relative rounded-xl border border-surface-200/80 bg-white px-5 py-6 shadow-sm sm:px-6">
      <div className="absolute right-3 top-3" ref={menuRef}>
        <button
          type="button"
          className="rounded-lg p-1.5 text-surface-400 transition hover:bg-surface-50 hover:text-surface-700"
          aria-label="More options"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <MoreVertIcon className="!text-[20px]" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-xl border border-surface-200 bg-white py-1 shadow-lg">
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-surface-700 transition hover:bg-brand-50 hover:text-brand-800"
              onClick={() => {
                setMenuOpen(false);
                setIdCardOpen(true);
              }}
            >
              <BadgeOutlinedIcon className="!text-[18px]" />
              ID card
            </button>
            {canManageAccess && (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-surface-700 transition hover:bg-brand-50 hover:text-brand-800"
                onClick={() => {
                  setMenuOpen(false);
                  setAccessOpen(true);
                }}
              >
                <AdminPanelSettingsOutlinedIcon className="!text-[18px]" />
                Manage access
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <div className="flex shrink-0 flex-col items-center px-2">
          <div className="relative">
            <Avatar name={name} src={employee.avatar} size="xl" />
            <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-surface-700 text-white shadow-sm">
              <EditOutlinedIcon className="!text-[11px]" />
            </span>
          </div>
          <p className="mt-3 max-w-[160px] text-center text-sm font-bold text-surface-900">
            {name}
          </p>
        </div>

        <div className="grid min-w-0 flex-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <HeaderField label="HR Employee Number" value={employee.employeeId} />
          <HeaderField label="Designation" value={employee.designation} />
          <HeaderField label="Mobile" value={employee.phone} />
          <HeaderField label="Department" value={employee.department} />
          <HeaderField
            label="Work Email"
            value={employee.workEmail || employee.email}
          />
        </div>
      </div>

      <EmployeeIdCardModal
        open={idCardOpen}
        employee={employee}
        onClose={() => setIdCardOpen(false)}
      />

      <RoleAccessModal
        open={accessOpen}
        employee={employee}
        onClose={() => setAccessOpen(false)}
      />
    </div>
  );
}
