import { Navigate } from 'react-router-dom';

/** Legacy onboarding entry — redirects to the Add Employee page route. */
export function OnboardingPage() {
  return <Navigate to="/employees/new" replace />;
}

export { AddEmployeePage } from './AddEmployeePage';
