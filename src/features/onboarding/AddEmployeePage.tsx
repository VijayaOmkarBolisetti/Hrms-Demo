import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Button, Stepper } from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  addEmployeeDefaults,
  addEmployeeSteps,
  compensationCopy,
  createEmployeeFromOnboarding,
  CREATED_EMPLOYEE_DEFAULT_PASSWORD,
  getAddEmployeeDefaultString,
  getOnboardingDepartmentOptions,
  getOnboardingJobTitleOptions,
  getNumberSeriesForOrg,
  getSelectedOnboardingDocumentIds,
  getHolidayListOptionsForBranch,
  getTimeAttendLeavePlansForBranch,
  getTimeAttendShifts,
  getVisibleBranches,
  getVisibleEmployees,
  toEmployeeSelectOptions,
  holidayListIdForBranch,
  ORG_HOLIDAY_LIST_ID,
  nextEmployeeNumber,
  useSession,
  workCountryOptions,
} from '@/shared/data';
import type { Employee } from '@/shared/types';
import {
  BasicDetailsStep,
  CompensationStep,
  JobDetailsStep,
  WorkDetailsStep,
} from './AddEmployeeSteps';

function requiredMsg(label: string) {
  return `${label} is required`;
}

export function AddEmployeePage() {
  const { session } = useSession();
  const navigate = useNavigate();
  const myOrg = session.organization;
  const numberSeries = useMemo(
    () => getNumberSeriesForOrg(myOrg.code, myOrg.id),
    [myOrg.code, myOrg.id],
  );

  const [step, setStep] = useState(0);
  const [created, setCreated] = useState(false);
  const [createdEmployeeId, setCreatedEmployeeId] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<string, string>>>({});
  const [jobTitleRevision, setJobTitleRevision] = useState(0);

  const [country, setCountry] = useState(getAddEmployeeDefaultString('country', 'India'));
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState(getAddEmployeeDefaultString('gender'));
  const [dob, setDob] = useState('');
  const [nationality, setNationality] = useState(getAddEmployeeDefaultString('nationality'));
  const [series, setSeries] = useState(getAddEmployeeDefaultString('series', 'full_time'));
  const [employeeNumber, setEmployeeNumber] = useState('');

  const [workEmail, setWorkEmail] = useState('');
  const [countryCode, setCountryCode] = useState(getAddEmployeeDefaultString('countryCode'));
  const [phone, setPhone] = useState('');

  const [joiningDate, setJoiningDate] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [showSecondaryJobTitle, setShowSecondaryJobTitle] = useState(false);
  const [secondaryJobTitle, setSecondaryJobTitle] = useState('');
  const [timeType, setTimeType] = useState(getAddEmployeeDefaultString('timeType'));
  const [branchId, setBranchId] = useState(session.branchId ?? '');
  const [businessUnit, setBusinessUnit] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [location, setLocation] = useState('');
  const [workerType, setWorkerType] = useState(getAddEmployeeDefaultString('workerType'));
  const [managerId, setManagerId] = useState('');
  const [probation, setProbation] = useState(getAddEmployeeDefaultString('probation'));
  const [notice, setNotice] = useState(getAddEmployeeDefaultString('notice'));

  const [inviteLogin, setInviteLogin] = useState(true);
  const [enableOnboarding, setEnableOnboarding] = useState(true);
  const [onboardingDocIds, setOnboardingDocIds] = useState(() =>
    getSelectedOnboardingDocumentIds(myOrg.id, null),
  );
  const [leavePlan, setLeavePlan] = useState('');
  const [holidayList, setHolidayList] = useState(ORG_HOLIDAY_LIST_ID);
  const [attendanceOn, setAttendanceOn] = useState(true);
  const [shiftId, setShiftId] = useState('');
  const [weeklyOff, setWeeklyOff] = useState(getAddEmployeeDefaultString('weeklyOff'));
  const [attendanceNumber, setAttendanceNumber] = useState('');
  const [timeTrackingPolicy, setTimeTrackingPolicy] = useState(
    getAddEmployeeDefaultString('timeTrackingPolicy'),
  );
  const [penalizationPolicy, setPenalizationPolicy] = useState(
    getAddEmployeeDefaultString('penalizationPolicy'),
  );
  const [overtimePolicy, setOvertimePolicy] = useState(
    getAddEmployeeDefaultString('overtimePolicy'),
  );

  const [payrollEnabled, setPayrollEnabled] = useState(true);
  const [payGroup, setPayGroup] = useState(getAddEmployeeDefaultString('payGroup'));
  const [annualSalary, setAnnualSalary] = useState('');
  const [salaryFreq, setSalaryFreq] = useState(getAddEmployeeDefaultString('salaryFreq'));
  const [bonusIncluded, setBonusIncluded] = useState(false);
  const [bonusAmount, setBonusAmount] = useState(
    String(addEmployeeDefaults.bonusAmount ?? ''),
  );
  const [pfEligible, setPfEligible] = useState(Boolean(addEmployeeDefaults.pfEligible ?? true));
  const [esiEligible, setEsiEligible] = useState(Boolean(addEmployeeDefaults.esiEligible ?? false));
  const [pfCalculationMode, setPfCalculationMode] = useState<'formula' | 'fixed'>(
    addEmployeeDefaults.pfCalculationMode === 'fixed' ? 'fixed' : 'formula',
  );
  const [pfFixedAmount, setPfFixedAmount] = useState(
    String(addEmployeeDefaults.pfFixedAmount ?? compensationCopy.defaultPfFixedAmount ?? 1800),
  );
  const [structureType, setStructureType] = useState(getAddEmployeeDefaultString('structureType'));
  const [taxRegime, setTaxRegime] = useState(getAddEmployeeDefaultString('taxRegime'));
  const [detailedBreakup, setDetailedBreakup] = useState(true);

  const branchOptions = useMemo(
    () => getVisibleBranches(session).map((b) => ({ label: b.name, value: b.id })),
    [session],
  );
  const shiftOptions = useMemo(
    () =>
      getTimeAttendShifts(session).map((s) => ({
        label: `${s.name} (${s.startTime} – ${s.endTime})`,
        value: s.id,
      })),
    [session],
  );
  const leavePlanSelectOptions = useMemo(() => {
    const plans = getTimeAttendLeavePlansForBranch(branchId, session).map((p) => ({
      label: p.isDefault
        ? `${p.name} (Default)`
        : p.branchName
          ? `${p.name} · ${p.branchName}`
          : p.name,
      value: p.id,
    }));
    return plans.length > 0
      ? plans
      : [{ label: 'Standard Leave Plan', value: `plan-${session.organization.id}-fallback` }];
  }, [branchId, session]);
  const holidayListSelectOptions = useMemo(
    () => getHolidayListOptionsForBranch(branchId, session),
    [branchId, session],
  );
  const departmentOptions = useMemo(
    () => getOnboardingDepartmentOptions(myOrg.id),
    [myOrg.id],
  );
  const jobTitleOptions = useMemo(() => {
    void jobTitleRevision;
    return getOnboardingJobTitleOptions(myOrg.id);
  }, [myOrg.id, jobTitleRevision]);
  const managerOptions = useMemo(
    () => toEmployeeSelectOptions(getVisibleEmployees(session)),
    [session],
  );

  const selectedBranch = branchOptions.find((b) => b.value === branchId);
  const selectedShift = shiftOptions.find((s) => s.value === shiftId);

  useEffect(() => {
    if (session.isBranchAdmin && session.branchId) setBranchId(session.branchId);
  }, [session]);

  useEffect(() => {
    setOnboardingDocIds(getSelectedOnboardingDocumentIds(myOrg.id, branchId || null));
  }, [myOrg.id, branchId]);

  useEffect(() => {
    if (shiftId && !shiftOptions.some((o) => o.value === shiftId)) {
      setShiftId('');
    }
  }, [shiftId, shiftOptions]);

  useEffect(() => {
    if (leavePlan && !leavePlanSelectOptions.some((o) => o.value === leavePlan)) {
      setLeavePlan(leavePlanSelectOptions[0]?.value ?? '');
    } else if (!leavePlan && leavePlanSelectOptions[0]) {
      setLeavePlan(leavePlanSelectOptions[0].value);
    }
  }, [branchId, leavePlan, leavePlanSelectOptions]);

  useEffect(() => {
    const preferred = branchId ? holidayListIdForBranch(branchId) : ORG_HOLIDAY_LIST_ID;
    if (!holidayListSelectOptions.some((o) => o.value === holidayList)) {
      setHolidayList(
        holidayListSelectOptions.find((o) => o.value === preferred)?.value ??
          holidayListSelectOptions[0]?.value ??
          ORG_HOLIDAY_LIST_ID,
      );
    }
  }, [branchId, holidayList, holidayListSelectOptions]);

  useEffect(() => {
    const parts = [firstName, middleName, lastName].filter(Boolean);
    if (parts.length) setDisplayName(parts.join(' '));
  }, [firstName, middleName, lastName]);

  useEffect(() => {
    const selected = numberSeries.find((s) => s.value === series);
    if (!selected || series === 'manual') return;
    setEmployeeNumber(
      nextEmployeeNumber(selected.prefix || myOrg.code, selected.startNumber),
    );
  }, [series, numberSeries, myOrg.code]);

  useEffect(() => {
    if (!branchId || location) return;
    const branch = getVisibleBranches(session).find((b) => b.id === branchId);
    if (branch) setLocation(branch.city);
  }, [branchId, location, session]);

  const mapEmploymentType = (): Employee['employmentType'] => {
    const raw = timeType.toLowerCase();
    if (raw.includes('part')) return 'Part-time';
    if (raw.includes('contract') || workerType.toLowerCase().includes('contract')) return 'Contract';
    if (raw.includes('intern') || workerType.toLowerCase().includes('intern')) return 'Intern';
    return 'Full-time';
  };

  const validateStep = (current: number): boolean => {
    const nextErrors: Partial<Record<string, string>> = {};

    if (current === 0) {
      if (!firstName.trim()) nextErrors.firstName = requiredMsg('First Name');
      if (!lastName.trim()) nextErrors.lastName = requiredMsg('Last Name');
      if (!displayName.trim()) nextErrors.displayName = requiredMsg('Display Name');
      if (!dob.trim()) nextErrors.dob = requiredMsg('Date of Birth');
      if (!employeeNumber.trim()) nextErrors.employeeNumber = requiredMsg('Employee Number');
      if (!workEmail.trim()) nextErrors.workEmail = requiredMsg('Work Email');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail.trim())) {
        nextErrors.workEmail = 'Enter a valid work email';
      }
    }

    if (current === 1) {
      if (!joiningDate.trim()) nextErrors.joiningDate = requiredMsg('Joining Date');
      if (!jobTitle.trim()) nextErrors.jobTitle = requiredMsg('Job Title');
      if (!timeType.trim()) nextErrors.timeType = requiredMsg('Time Type');
      if (!branchId.trim()) nextErrors.branchId = requiredMsg('Branch Name');
      if (!businessUnit.trim()) nextErrors.businessUnit = requiredMsg('Business Unit');
      if (!departmentId.trim()) nextErrors.departmentId = requiredMsg('Department');
      if (!location.trim()) nextErrors.location = requiredMsg('Location');
      if (!workerType.trim()) nextErrors.workerType = requiredMsg('Worker Type');
      if (!managerId.trim()) nextErrors.managerId = requiredMsg('Reporting Manager');
      if (!probation.trim()) nextErrors.probation = requiredMsg('Probation Policy');
      if (!notice.trim()) nextErrors.notice = requiredMsg('Notice Period');
    }

    if (current === 2) {
      if (attendanceOn) {
        if (!shiftId.trim()) nextErrors.shiftId = requiredMsg('Shift');
        if (!weeklyOff.trim()) nextErrors.weeklyOff = requiredMsg('Weekly Off');
        if (!attendanceNumber.trim()) {
          nextErrors.attendanceNumber = requiredMsg('Attendance Number');
        }
        if (!timeTrackingPolicy.trim()) {
          nextErrors.timeTrackingPolicy = requiredMsg('Time Tracking Policy');
        }
        if (!penalizationPolicy.trim()) {
          nextErrors.penalizationPolicy = requiredMsg('Penalization Policy');
        }
        if (!overtimePolicy.trim()) nextErrors.overtimePolicy = requiredMsg('Overtime');
      }
      if (!leavePlan.trim()) nextErrors.leavePlan = requiredMsg('Leave Plan');
      if (!holidayList.trim()) nextErrors.holidayList = requiredMsg('Holiday List');
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const finishCreate = (includePayroll: boolean) => {
    const departmentLabel =
      departmentOptions.find((d) => d.value === departmentId)?.label || departmentId;
    const designationLabel =
      jobTitleOptions.find((d) => d.value === jobTitle)?.label || jobTitle;
    const designationWithSecondary = secondaryJobTitle.trim()
      ? `${designationLabel} / ${secondaryJobTitle.trim()}`
      : designationLabel;
    const manager = managerOptions.find((m) => m.value === managerId);
    const phoneDisplay = [countryCode, phone].filter(Boolean).join(' ').trim();

    const { employee, finance } = createEmployeeFromOnboarding({
      organizationId: myOrg.id,
      organizationName: myOrg.name,
      organizationCode: myOrg.code,
      firstName,
      lastName,
      middleName,
      displayName,
      gender,
      dateOfBirth: dob,
      nationality,
      employeeNumber,
      workEmail,
      phone: phoneDisplay,
      country,
      joiningDate,
      designation: designationWithSecondary,
      department: departmentLabel,
      employmentType: mapEmploymentType(),
      branchId,
      branchName: selectedBranch?.label || '',
      shiftId,
      shiftName: selectedShift?.label || '',
      location,
      reportingManager: manager?.label || '',
      reportingManagerId: managerId || undefined,
      payrollEnabled: includePayroll && payrollEnabled,
      payGroup,
      annualSalary: Number(String(annualSalary).replace(/,/g, '')) || 0,
      salaryFreq,
      bonusIncluded,
      bonusAmount: Number(String(bonusAmount).replace(/,/g, '')) || 0,
      pfEligible,
      esiEligible,
      pfCalculationMode,
      pfFixedAmount:
        Number(String(pfFixedAmount).replace(/,/g, '')) || compensationCopy.defaultPfFixedAmount,
      structurePresetId: structureType,
      taxRegime,
    });

    const createdPayload = {
      employee,
      finance,
      login: {
        email: workEmail.trim(),
        password: CREATED_EMPLOYEE_DEFAULT_PASSWORD,
      },
      workDetails: {
        inviteLogin,
        enableOnboarding,
        onboardingDocIds,
        leavePlan,
        holidayList,
        attendanceOn,
        weeklyOff,
        attendanceNumber,
        timeTrackingPolicy,
        penalizationPolicy,
        overtimePolicy,
      },
      jobDetails: {
        businessUnit,
        probation,
        notice,
        secondaryJobTitle: secondaryJobTitle.trim() || undefined,
        series,
      },
    };

    // Dev-only: the payload carries the seeded login password.
    if (import.meta.env.DEV) {
      console.log('[HRMS] Employee created', createdPayload);
      console.log('[HRMS] Employee created (JSON)\n', JSON.stringify(createdPayload, null, 2));
    }

    setCreatedEmployeeId(employee.id);
    setCreated(true);
  };

  const goBack = () => {
    setFieldErrors({});
    if (step === 0) navigate('/employees');
    else setStep((s) => s - 1);
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    if (step < addEmployeeSteps.length - 1) setStep((s) => s + 1);
    else finishCreate(true);
  };

  return (
    <PageLayout className="max-w-5xl">
      <div className="mb-4 flex items-start gap-3">
        <Link
          to="/employees"
          className="mt-0.5 rounded-xl p-1.5 text-surface-600 transition hover:bg-surface-100"
          aria-label="Back to employees"
        >
          <ArrowBackIcon className="!text-[22px]" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-surface-900">
            Add Employee
          </h1>
          <p className="mt-0.5 text-sm text-surface-500">
            Creating under {myOrg.name} ({myOrg.code}) · Country, Branch & Shift included
          </p>
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-surface-200/70 bg-white px-4 py-4 shadow-sm sm:px-6">
        <Stepper steps={addEmployeeSteps} current={step} />
      </div>

      {created ? (
        <div className="rounded-2xl border border-success-100 bg-success-50/60 p-8 text-center">
          <p className="font-display text-xl font-semibold text-surface-900">Employee created</p>
          <p className="mt-2 text-sm text-surface-600">
            {displayName || `${firstName} ${lastName}`} · {employeeNumber}
          </p>
          <p className="mt-1 text-sm font-medium text-surface-800">
            {selectedBranch?.label || 'Branch'} · {selectedShift?.label || 'Shift pending'} ·{' '}
            {country}
          </p>
          <p className="mt-1 text-xs text-surface-500">
            Salary and PF details are saved on the employee Finance tab.
          </p>
          <p className="mt-2 rounded-lg border border-surface-200 bg-white px-3 py-2 text-left text-xs text-surface-600">
            <span className="font-semibold text-surface-800">Employee login:</span>{' '}
            <span className="font-mono">{workEmail}</span>
            <br />
            <span className="font-semibold text-surface-800">Password:</span>{' '}
            <span className="font-mono">{CREATED_EMPLOYEE_DEFAULT_PASSWORD}</span>
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => navigate('/employees')}>
              Back to employees
            </Button>
            {createdEmployeeId ? (
              <Button onClick={() => navigate(`/employees/${createdEmployeeId}/finance`)}>
                View Finance
              </Button>
            ) : null}
            <Button
              variant="outline"
              onClick={() => {
                setCreated(false);
                setCreatedEmployeeId('');
                setStep(0);
                setFieldErrors({});
              }}
            >
              Add another
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-surface-200/70 bg-white px-5 py-6 shadow-sm sm:px-8">
          {step === 0 && (
            <BasicDetailsStep
              countries={workCountryOptions}
              numberSeries={numberSeries}
              country={country}
              setCountry={setCountry}
              firstName={firstName}
              setFirstName={setFirstName}
              middleName={middleName}
              setMiddleName={setMiddleName}
              lastName={lastName}
              setLastName={setLastName}
              displayName={displayName}
              setDisplayName={setDisplayName}
              gender={gender}
              setGender={setGender}
              dob={dob}
              setDob={setDob}
              nationality={nationality}
              setNationality={setNationality}
              series={series}
              setSeries={setSeries}
              employeeNumber={employeeNumber}
              setEmployeeNumber={setEmployeeNumber}
              workEmail={workEmail}
              setWorkEmail={setWorkEmail}
              countryCode={countryCode}
              setCountryCode={setCountryCode}
              phone={phone}
              setPhone={setPhone}
              fieldErrors={fieldErrors}
            />
          )}

          {step === 1 && (
            <JobDetailsStep
              organizationId={myOrg.id}
              branchLocked={session.isBranchAdmin}
              joiningDate={joiningDate}
              setJoiningDate={setJoiningDate}
              jobTitle={jobTitle}
              setJobTitle={setJobTitle}
              jobTitleOptions={jobTitleOptions}
              onJobTitlesChanged={() => setJobTitleRevision((n) => n + 1)}
              showSecondaryJobTitle={showSecondaryJobTitle}
              setShowSecondaryJobTitle={setShowSecondaryJobTitle}
              secondaryJobTitle={secondaryJobTitle}
              setSecondaryJobTitle={setSecondaryJobTitle}
              timeType={timeType}
              setTimeType={setTimeType}
              branchId={branchId}
              setBranchId={setBranchId}
              branchOptions={branchOptions}
              businessUnit={businessUnit}
              setBusinessUnit={setBusinessUnit}
              departmentId={departmentId}
              setDepartmentId={setDepartmentId}
              departmentOptions={departmentOptions}
              location={location}
              setLocation={setLocation}
              workerType={workerType}
              setWorkerType={setWorkerType}
              managerId={managerId}
              setManagerId={setManagerId}
              managerOptions={managerOptions}
              probation={probation}
              setProbation={setProbation}
              notice={notice}
              setNotice={setNotice}
              fieldErrors={fieldErrors}
            />
          )}

          {step === 2 && (
            <WorkDetailsStep
              inviteLogin={inviteLogin}
              setInviteLogin={setInviteLogin}
              enableOnboarding={enableOnboarding}
              setEnableOnboarding={setEnableOnboarding}
              onboardingDocIds={onboardingDocIds}
              setOnboardingDocIds={setOnboardingDocIds}
              leavePlan={leavePlan}
              setLeavePlan={setLeavePlan}
              leavePlanOptions={leavePlanSelectOptions}
              holidayList={holidayList}
              setHolidayList={setHolidayList}
              holidayListOptions={holidayListSelectOptions}
              attendanceOn={attendanceOn}
              setAttendanceOn={setAttendanceOn}
              branchId={branchId}
              shiftId={shiftId}
              setShiftId={setShiftId}
              shiftOptions={shiftOptions}
              weeklyOff={weeklyOff}
              setWeeklyOff={setWeeklyOff}
              attendanceNumber={attendanceNumber}
              setAttendanceNumber={setAttendanceNumber}
              timeTrackingPolicy={timeTrackingPolicy}
              setTimeTrackingPolicy={setTimeTrackingPolicy}
              penalizationPolicy={penalizationPolicy}
              setPenalizationPolicy={setPenalizationPolicy}
              overtimePolicy={overtimePolicy}
              setOvertimePolicy={setOvertimePolicy}
              fieldErrors={fieldErrors}
            />
          )}

          {step === 3 && (
            <CompensationStep
              payrollEnabled={payrollEnabled}
              setPayrollEnabled={setPayrollEnabled}
              payGroup={payGroup}
              setPayGroup={setPayGroup}
              annualSalary={annualSalary}
              setAnnualSalary={setAnnualSalary}
              salaryFreq={salaryFreq}
              setSalaryFreq={setSalaryFreq}
              bonusIncluded={bonusIncluded}
              setBonusIncluded={setBonusIncluded}
              bonusAmount={bonusAmount}
              setBonusAmount={setBonusAmount}
              pfEligible={pfEligible}
              setPfEligible={setPfEligible}
              esiEligible={esiEligible}
              setEsiEligible={setEsiEligible}
              pfCalculationMode={pfCalculationMode}
              setPfCalculationMode={setPfCalculationMode}
              pfFixedAmount={pfFixedAmount}
              setPfFixedAmount={setPfFixedAmount}
              structureType={structureType}
              setStructureType={setStructureType}
              taxRegime={taxRegime}
              setTaxRegime={setTaxRegime}
              detailedBreakup={detailedBreakup}
              setDetailedBreakup={setDetailedBreakup}
              joiningDate={joiningDate}
            />
          )}

          {(selectedBranch || selectedShift) && step > 0 && (
            <div className="mt-8 rounded-xl border border-surface-100 bg-surface-50 px-4 py-3 text-xs text-surface-600">
              <span className="font-semibold text-surface-800">Selected: </span>
              {[
                `Org ID series: ${myOrg.code}`,
                `Employee #: ${employeeNumber}`,
                country && `Country: ${country}`,
                selectedBranch && `Branch: ${selectedBranch.label}`,
                businessUnit && `BU: ${businessUnit}`,
                selectedShift && `Shift: ${selectedShift.label}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-end gap-2 border-t border-surface-100 pt-5">
            {step === 0 ? (
              <Button variant="outline" size="sm" onClick={() => navigate('/employees')}>
                Cancel
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={goBack}>
                Back
              </Button>
            )}
            {step === addEmployeeSteps.length - 1 && (
              <Button variant="outline" size="sm" onClick={() => finishCreate(false)}>
                Skip this Step
              </Button>
            )}
            <Button size="sm" onClick={goNext}>
              {step === addEmployeeSteps.length - 1
                ? 'Finish'
                : step === 2
                  ? 'Save & Continue'
                  : 'Continue'}
            </Button>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
