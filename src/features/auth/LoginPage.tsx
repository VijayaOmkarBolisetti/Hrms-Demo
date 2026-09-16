import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { OrganizationLogo } from '@/components/navigation';
import { AuthLayout } from '@/layouts';
import { Button, Checkbox, Input } from '@/components/ui';
import {
  CREATED_EMPLOYEE_DEFAULT_PASSWORD,
  demoAccountLabel,
  demoAccounts,
  listCreatedEmployees,
  platformBranding,
  resolveLoginAccount,
  roleLabel,
  usePlatform,
  useSession,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

export function LoginPage() {
  const navigate = useNavigate();
  const { signIn } = useSession();
  const { getEmployeeRole } = usePlatform();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const platformAccounts = demoAccounts.filter((a) => a.role === 'super_admin');
  const orgAdminAccounts = demoAccounts.filter((a) => a.role === 'org_admin');
  const branchAdminAccounts = demoAccounts.filter((a) => a.role === 'branch_admin');
  const employeeAccounts = demoAccounts.filter((a) => a.role === 'employee');
  const createdEmployees = useMemo(() => listCreatedEmployees(), []);

  const renderAccountButton = (account: (typeof demoAccounts)[number]) => (
    <li key={account.email}>
      <button
        type="button"
        onClick={() => pickAccount(account.email)}
        className={cn(
          'w-full rounded-xl border px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/60',
          email === account.email
            ? 'border-brand-400 bg-brand-50'
            : 'border-surface-200 bg-white',
        )}
      >
        <p className="text-sm font-medium text-surface-800">{demoAccountLabel(account)}</p>
        <p className="mt-0.5 font-mono text-xs text-brand-700">{account.email}</p>
      </button>
    </li>
  );

  const goAfterLogin = (loginEmail: string) => {
    const account = resolveLoginAccount(loginEmail);
    navigate(account?.role === 'super_admin' ? '/platform' : '/');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = signIn(email, password);
    if (!ok) {
      setError(
        `Demo accounts: any password. New employees: use work email + ${CREATED_EMPLOYEE_DEFAULT_PASSWORD}.`,
      );
      return;
    }
    setError('');
    goAfterLogin(email);
  };

  const pickAccount = (accountEmail: string) => {
    setEmail(accountEmail);
    setPassword('');
    setError('');
    signIn(accountEmail);
    goAfterLogin(accountEmail);
  };

  const pickCreatedEmployee = (workEmail: string) => {
    setEmail(workEmail);
    setPassword(CREATED_EMPLOYEE_DEFAULT_PASSWORD);
    setError('');
    const ok = signIn(workEmail, CREATED_EMPLOYEE_DEFAULT_PASSWORD);
    if (!ok) {
      setError('Could not sign in as this created employee.');
      return;
    }
    goAfterLogin(workEmail);
  };

  return (
    <AuthLayout>
      <div className="rounded-2xl border border-surface-200 bg-white p-8 shadow-[var(--shadow-elevated)]">
        <div className="mb-8 lg:hidden">
          <div className="mb-4">
            <OrganizationLogo
              organizationId={platformBranding.organizationId}
              name={platformBranding.name}
              code={platformBranding.code}
              className="h-9 max-w-[180px]"
            />
          </div>
        </div>
        <h1 className="font-display text-2xl font-semibold text-surface-900">Sign in</h1>
        <p className="mt-1 text-sm text-surface-500">
          Global Admin runs the platform. Org / Branch Admins and Employees use company HRMS.
        </p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <Input
            label="Work email"
            type="email"
            placeholder={
              orgAdminAccounts[0]?.email ??
              platformAccounts[0]?.email ??
              employeeAccounts[0]?.email ??
              'you@company.com'
            }
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
            helper={`Demo accounts: any password. New employees: ${CREATED_EMPLOYEE_DEFAULT_PASSWORD}`}
          />
          {error && <p className="text-sm text-danger-600">{error}</p>}
          <div className="flex items-center justify-between text-sm">
            <Checkbox label="Remember me" defaultChecked align="center" />
            <span className="font-medium text-brand-700">Forgot password?</span>
          </div>
          <Button fullWidth type="submit" className="mt-2">
            Continue to dashboard
          </Button>
        </form>

        <div className="mt-6 border-t border-surface-100 pt-5">
          {platformAccounts.length > 0 && (
            <>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-400">
                Global Admin (platform)
              </p>
              <ul className="mb-5 space-y-2">{platformAccounts.map(renderAccountButton)}</ul>
            </>
          )}

          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-400">
            Org Admins (switch company)
          </p>
          <ul className="mb-5 space-y-2">{orgAdminAccounts.map(renderAccountButton)}</ul>

          {branchAdminAccounts.length > 0 && (
            <>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-400">
                Branch Admins
              </p>
              <ul className="mb-5 space-y-2">{branchAdminAccounts.map(renderAccountButton)}</ul>
            </>
          )}

          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-400">
            Employee accounts
          </p>
          <ul className="space-y-2">{employeeAccounts.map(renderAccountButton)}</ul>

          {createdEmployees.length > 0 ? (
            <>
              <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-surface-400">
                Provisioned / newly created accounts
              </p>
              <p className="mb-2 text-xs text-surface-500">
                Password: <span className="font-mono">{CREATED_EMPLOYEE_DEFAULT_PASSWORD}</span>
              </p>
              <ul className="space-y-2">
                {createdEmployees.map((emp) => {
                  const workEmail = emp.workEmail || emp.email;
                  const role = getEmployeeRole(emp.id) ?? 'employee';
                  return (
                    <li key={emp.id}>
                      <button
                        type="button"
                        onClick={() => pickCreatedEmployee(workEmail)}
                        className={cn(
                          'w-full rounded-xl border px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/60',
                          email.toLowerCase() === workEmail.toLowerCase()
                            ? 'border-brand-400 bg-brand-50'
                            : 'border-surface-200 bg-white',
                        )}
                      >
                        <p className="text-sm font-medium text-surface-800">
                          {roleLabel(role)} · {emp.firstName} {emp.lastName} ·{' '}
                          {emp.organizationName}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-brand-700">{workEmail}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          <p className="mt-3 text-center text-xs text-surface-400">
            Already inside?{' '}
            <Link to="/" className="font-medium text-brand-700 hover:underline">
              Go to dashboard
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
