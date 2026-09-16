import { getActiveOrgLogoUrl } from '@/shared/data/orgBranding';
import { getDocumentOrgMeta } from '@/shared/data/documentTemplateContent';
import { appToday } from '@/shared/data/dashboard';
import { fullName } from '@/shared/utils/cn';

export type GenerateFormState = {
  employeeName: string;
  employeeEmail: string;
  designation: string;
  department: string;
  branch: string;
  dateOfJoining: string;
  lastWorkingDay: string;
  employeeId: string;
  address: string;
  phoneNumber: string;
  ctc: string;
  issuingDate: string;
};

export function todayIsoDate(): string {
  return appToday;
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function formatDisplayDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const month = d.toLocaleDateString('en-IN', { month: 'short' });
  const year = d.getFullYear();
  return `${ordinal(day)} ${month}, ${year}`;
}

function formatDisplayDateWithSup(iso: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const suffix = ordinal(day).replace(String(day), '');
  const month = d.toLocaleDateString('en-IN', { month: 'short' });
  const year = d.getFullYear();
  return `${day}<sup>${suffix}</sup> ${month}, ${year}`;
}

function formatAddressLines(address: string): string {
  if (!address.trim()) return '';
  return address
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('<br/>');
}

function buildOrgLogoBlock(organizationId: string, organizationName: string): string {
  const logoUrl = getActiveOrgLogoUrl(organizationId);
  if (logoUrl) {
    return `<div class="logo"><img src="${logoUrl}" alt="${organizationName}" /></div>`;
  }
  return `<div class="logo" style="font-size:20px;font-weight:700;color:#4f46e5;letter-spacing:-.02em">${organizationName}</div>`;
}

export function generateDocumentContent(
  templateContent: string,
  form: GenerateFormState,
  organizationId: string,
  organizationName: string,
): string {
  if (!templateContent || !form.employeeName.trim()) return '';

  const orgMeta = getDocumentOrgMeta(organizationId);
  const legalName = orgMeta?.legalName ?? organizationName;
  const footerAddress = orgMeta?.footerAddress ?? '';

  const firstName = form.employeeName.trim().split(/\s+/)[0] ?? form.employeeName;
  const ctcDisplay = form.ctc.trim() || '—';
  const replacements: Record<string, string> = {
    '{{org_logo_block}}': buildOrgLogoBlock(organizationId, organizationName),
    '{{employee_name}}': form.employeeName,
    '{{employee_first_name}}': firstName,
    '{{employee_email}}': form.employeeEmail,
    '{{designation}}': form.designation,
    '{{department}}': form.department,
    '{{branch}}': form.branch || organizationName,
    '{{joining_date}}': formatDisplayDateWithSup(form.dateOfJoining),
    '{{date_of_joining}}': formatDisplayDateWithSup(form.dateOfJoining),
    '{{last_working_day}}': formatDisplayDateWithSup(form.lastWorkingDay),
    '{{issuing_date}}': formatDisplayDate(form.issuingDate),
    '{{current_date}}': formatDisplayDate(form.issuingDate),
    '{{employee_id}}': form.employeeId,
    '{{address}}': formatAddressLines(form.address),
    '{{phone_number}}': form.phoneNumber,
    '{{phone_no}}': form.phoneNumber,
    '{{ctc}}': ctcDisplay,
    '{{salary}}': ctcDisplay,
    '{{organization_name}}': organizationName,
    '{{organization_legal_name}}': legalName,
    '{{organization_legal_name_upper}}': legalName.toUpperCase(),
    '{{organization_footer_address}}': footerAddress,
  };

  let html = templateContent;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.replaceAll(token, value);
  }
  return html;
}

export async function downloadDocumentPdf(
  previewElement: HTMLElement,
  fileName: string,
): Promise<void> {
  const html2canvas = (await import('html2canvas')).default;
  const { jsPDF } = await import('jspdf');

  const temp = document.createElement('div');
  temp.style.position = 'fixed';
  temp.style.left = '-9999px';
  temp.style.top = '0';
  temp.style.width = '794px';
  temp.style.background = '#fff';
  temp.innerHTML = previewElement.innerHTML;
  document.body.appendChild(temp);

  try {
    const canvas = await html2canvas(temp, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(fileName);
  } finally {
    document.body.removeChild(temp);
  }
}

export function employeeOptionLabel(emp: {
  firstName: string;
  lastName: string;
  designation: string;
  employeeId: string;
}) {
  return `${fullName(emp.firstName, emp.lastName)}, ${emp.designation} - ${emp.employeeId}`;
}
