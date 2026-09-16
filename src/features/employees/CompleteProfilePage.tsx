import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import { Avatar, Button } from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  getAbout,
  getIdentityDocs,
  getProfileCompletion,
  getTeamProfileCompletion,
  hasIdentityData,
  identityCopy,
  useSession,
} from '@/shared/data';
import { cn, fullName } from '@/shared/utils/cn';

function ProgressBar({
  pct,
  className,
  barClassName,
}: {
  pct: number;
  className?: string;
  barClassName?: string;
}) {
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-200', className)}>
      <div
        className={cn('h-full rounded-full bg-warning-500 transition-all', barClassName)}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}

function SectionRow({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-surface-100 px-3 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-surface-800">{title}</p>
        <p className="text-xs text-surface-500">{subtitle}</p>
      </div>
    </div>
  );
}

function SelfCompleteProfile() {
  const { session } = useSession();
  const employee = session.user;
  const completion = getProfileCompletion(employee);
  const about = getAbout(employee.id);
  const identity = getIdentityDocs(employee.id);
  const aadhaar = identity.find((d) => d.type === 'Aadhaar');
  const pan = identity.find((d) => d.type === 'PAN');

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-surface-200/70 bg-white px-5 py-5 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-surface-900">Profile Completion</h2>
            <p className="mt-0.5 text-xs text-surface-500">
              {completion.pct}% profile completion
            </p>
          </div>
          <span className="text-sm font-bold text-warning-600">{completion.pct}%</span>
        </div>
        <ProgressBar pct={completion.pct} className="mt-3" />
        {completion.remaining > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-warning-700">
            <WarningAmberRoundedIcon className="!text-[16px]" />
            {completion.remaining} fields remaining
          </p>
        )}
      </div>

      <section className="rounded-2xl border border-surface-200/70 bg-white px-5 py-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-surface-900">About</h3>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
          >
            <EditOutlinedIcon className="!text-[14px]" />
            Edit
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-surface-700">Professional Summary</p>
            <p className="mt-1 text-sm text-surface-500">
              {about.summary || 'No Information provided.'}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-surface-700">What I love about my job?</p>
            <p className="mt-1 text-sm text-surface-500">
              {about.loveAboutJob || 'No Information provided.'}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-surface-700">My Interests and Hobbies</p>
            <p className="mt-1 text-sm text-surface-500">
              {about.interests || 'No Information provided.'}
            </p>
          </div>
        </div>
      </section>

      {[
        {
          title: 'Personal Information',
          rows: [
            {
              icon: <PersonOutlineIcon className="!text-[20px]" />,
              title: 'Personal Details',
              subtitle: completion.fields.some((f) => f.section === 'Personal Information' && f.filled)
                ? 'Partially complete'
                : 'No Data Available',
            },
          ],
        },
        {
          title: 'Contact Information',
          rows: [
            {
              icon: <PhoneOutlinedIcon className="!text-[20px]" />,
              title: 'Contact Details',
              subtitle: completion.fields.find((f) => f.id === 'relation')?.filled
                ? 'Emergency contact on file'
                : 'No Data Available',
            },
          ],
        },
        {
          title: 'Identity Information',
          rows: [
            {
              icon: <ShieldOutlinedIcon className="!text-[20px]" />,
              title: aadhaar?.title ?? 'Aadhaar Card',
              subtitle:
                aadhaar && hasIdentityData(aadhaar)
                  ? aadhaar.statusLabel ?? aadhaar.status
                  : identityCopy.emptyMessage,
            },
            {
              icon: <ShieldOutlinedIcon className="!text-[20px]" />,
              title: pan?.title ?? 'PAN Card',
              subtitle:
                pan && hasIdentityData(pan)
                  ? pan.statusLabel ?? pan.status
                  : identityCopy.emptyMessage,
            },
          ],
        },
        {
          title: 'Address Information',
          rows: [
            {
              icon: <LocationOnOutlinedIcon className="!text-[20px]" />,
              title: 'Address',
              subtitle: employee.address ? employee.address : 'No Data Available',
            },
          ],
        },
        {
          title: 'Education',
          rows: [
            {
              icon: <SchoolOutlinedIcon className="!text-[20px]" />,
              title: 'Education',
              subtitle: completion.fields.find((f) => f.id === 'education')?.filled
                ? 'Education on file'
                : 'No Data Available',
            },
          ],
        },
        {
          title: 'Profile',
          rows: [
            {
              icon: <AccountCircleOutlinedIcon className="!text-[20px]" />,
              title: 'Profile Picture',
              subtitle: employee.avatar ? 'Uploaded' : 'No Data Available',
            },
          ],
        },
      ].map((section) => (
        <section
          key={section.title}
          className="rounded-2xl border border-surface-200/70 bg-white px-5 py-5 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-surface-900">
              {section.title}
            </h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              <EditOutlinedIcon className="!text-[14px]" />
              Edit
            </button>
          </div>
          <div className="space-y-2">
            {section.rows.map((row) => (
              <SectionRow key={row.title} icon={row.icon} title={row.title} subtitle={row.subtitle} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function AdminTeamCompletion() {
  const { session } = useSession();
  const navigate = useNavigate();
  const summary = getTeamProfileCompletion(session);
  const title = session.isSuperAdmin
    ? 'All employees · Profile completion'
    : `${session.organization.name} · Profile completion`;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-surface-200/70 bg-white px-4 py-4 shadow-sm">
          <p className="text-xs font-medium text-surface-500">Employees</p>
          <p className="mt-1 font-display text-2xl font-semibold text-surface-900">
            {summary.employeeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-surface-200/70 bg-white px-4 py-4 shadow-sm">
          <p className="text-xs font-medium text-surface-500">Avg. filled</p>
          <p className="mt-1 font-display text-2xl font-semibold text-warning-600">
            {summary.avgPct}%
          </p>
        </div>
        <div className="rounded-2xl border border-surface-200/70 bg-white px-4 py-4 shadow-sm">
          <p className="text-xs font-medium text-surface-500">Incomplete</p>
          <p className="mt-1 font-display text-2xl font-semibold text-surface-900">
            {summary.incompleteCount}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-surface-200/70 bg-white px-5 py-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-surface-900">{title}</h2>
            <p className="mt-0.5 text-xs text-surface-500">
              How many employees · how much profile filled
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-surface-500">
            <GroupsOutlinedIcon className="!text-[16px]" />
            {summary.completeCount} complete · {summary.incompleteCount} pending
          </span>
        </div>

        <ProgressBar pct={summary.avgPct} className="mb-5" />

        <div className="space-y-2">
          {summary.rows
            .slice()
            .sort((a, b) => a.completion.pct - b.completion.pct)
            .map(({ employee, completion }) => {
              const name = fullName(employee.firstName, employee.lastName);
              return (
                <button
                  key={employee.id}
                  type="button"
                  onClick={() => {
                    if (!session.isSuperAdmin) {
                      navigate(`/employees/${employee.id}`);
                    }
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border border-surface-100 px-3 py-3 text-left transition hover:border-brand-200 hover:bg-brand-50/40',
                    session.isSuperAdmin && 'cursor-default hover:border-surface-100 hover:bg-transparent',
                  )}
                >
                  <Avatar name={name} src={employee.avatar} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-surface-800">{name}</p>
                        <p className="truncate text-[11px] text-surface-500">
                          {employee.employeeId}
                          {session.isSuperAdmin
                            ? ` · ${employee.organizationName}`
                            : ` · ${employee.department}`}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 text-sm font-bold tabular-nums',
                          completion.pct < 40
                            ? 'text-warning-600'
                            : completion.pct < 80
                              ? 'text-brand-700'
                              : 'text-success-600',
                        )}
                      >
                        {completion.pct}%
                      </span>
                    </div>
                    <ProgressBar
                      pct={completion.pct}
                      className="mt-2 h-1.5"
                      barClassName={
                        completion.pct < 40
                          ? 'bg-warning-500'
                          : completion.pct < 80
                            ? 'bg-brand-500'
                            : 'bg-success-500'
                      }
                    />
                    <p className="mt-1 text-[11px] text-surface-400">
                      {completion.filled}/{completion.total} fields · {completion.remaining} remaining
                    </p>
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export function CompleteProfilePage() {
  const { session } = useSession();
  const isAdminView =
    session.isSuperAdmin || session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';
  const backTo = session.isSuperAdmin ? '/platform' : '/';

  return (
    <PageLayout className="max-w-3xl">
      <div className="mb-5 flex items-start gap-3">
        <Link
          to={backTo}
          className="mt-0.5 rounded-xl p-1.5 text-surface-600 transition hover:bg-surface-100"
          aria-label="Back"
        >
          <ArrowBackIcon className="!text-[22px]" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-surface-900">
            {isAdminView ? 'Employee Profile Completion' : 'Complete Your Profile'}
          </h1>
          <p className="mt-1 text-sm text-surface-500">
            {isAdminView
              ? 'Track how many employees have filled their profiles and how much is complete.'
              : 'Fill in the required fields to complete your profile'}
          </p>
        </div>
      </div>

      {isAdminView ? (
        <AdminTeamCompletion />
      ) : (
        <SelfCompleteProfile />
      )}

      {!isAdminView && (
        <div className="mt-4 flex justify-end">
          <Link to={`/employees/${session.user.id}`}>
            <Button variant="outline" size="sm">
              Open full profile
            </Button>
          </Link>
        </div>
      )}
    </PageLayout>
  );
}
