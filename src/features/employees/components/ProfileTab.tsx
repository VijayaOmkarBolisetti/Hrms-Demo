import type { Employee } from '@/shared/types';
import { AboutSection } from './AboutSection';
import { AddressSection } from './AddressSection';
import { ContactSection } from './ContactSection';
import { EducationSection } from './EducationSection';
import { IdentitySection } from './IdentitySection';
import { PersonalSection } from './PersonalSection';
import { RelationsSection } from './RelationsSection';
import { SkillsSection } from './SkillsSection';

export function ProfileTab({
  employee,
  onEmployeeChange,
}: {
  employee: Employee;
  onEmployeeChange?: () => void;
}) {
  return (
    <div className="space-y-4">
      <AboutSection employeeId={employee.id} />

      <PersonalSection employee={employee} onSaved={onEmployeeChange} />

      <ContactSection employee={employee} onSaved={onEmployeeChange} />

      <IdentitySection employeeId={employee.id} onSaved={onEmployeeChange} />

      <AddressSection employee={employee} onSaved={onEmployeeChange} />

      <SkillsSection employee={employee} onSaved={onEmployeeChange} />

      <EducationSection employeeId={employee.id} onSaved={onEmployeeChange} />

      <RelationsSection employeeId={employee.id} onSaved={onEmployeeChange} />
    </div>
  );
}
