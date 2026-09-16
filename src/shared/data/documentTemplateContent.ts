import metaJson from '@/shared/mock/documentOrgMeta.json';
import { getOrganizationById } from './organization';

export type DocumentOrgMeta = {
  legalName: string;
  footerAddress: string;
};

const metaByOrg = metaJson as Record<string, DocumentOrgMeta>;

const DOC_STYLES = `
.doc-page{font-family:'Segoe UI',Arial,sans-serif;padding:48px 56px 44px;line-height:1.75;color:#1e293b;font-size:14px;background:#fff}
.doc-page .logo{margin-bottom:24px}
.doc-page .logo img{height:32px;max-width:120px;object-fit:contain;display:block}
.doc-page .header-row{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;font-size:14px;color:#334155}
.doc-page .subject{text-align:center;font-weight:700;text-decoration:underline;margin:28px 0 22px;font-size:15px;letter-spacing:.4px;color:#0f172a}
.doc-page p{margin:0 0 16px;text-align:justify}
.doc-page .footer{margin-top:40px;padding-top:22px;border-top:1px dashed #94a3b8;text-align:center;font-size:12px;color:#64748b;line-height:1.6}
.doc-page .footer-title{font-weight:700;font-size:13px;color:#0f172a;margin-bottom:10px;letter-spacing:.4px;text-transform:uppercase}
`;

function wrapDocument(body: string) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>${DOC_STYLES}</style></head><body>${body}</body></html>`;
}

const OFFER_LETTER_BODY = `
<div class="doc-page">
  {{org_logo_block}}
  <div class="header-row">
    <span>{{employee_name}}</span>
    <span>{{issuing_date}}</span>
  </div>
  <p class="subject">OFFER LETTER</p>
  <p>Dear {{employee_name}},</p>
  <p>With reference to your application and subsequent interview, we are pleased to offer you employment with <strong>{{organization_legal_name}}</strong> as <strong>{{designation}}</strong>.</p>
  <p>You are requested to join us on <strong>{{joining_date}}</strong> at our <strong>{{branch}}</strong> location.</p>
  <p>Your total cost to company (CTC) will be <strong>{{ctc}}</strong>. On your joining, you will be governed by the rules and regulations of the company as amended from time to time.</p>
  <p>Your employment will be subject to successful completion of background verification (BGV) and submission of all required documents on or before your date of joining.</p>
  <p>You will be on probation for a period of six (6) months from your date of joining. Upon satisfactory performance, your employment will be confirmed in writing.</p>
  <p>Employee ID: <strong>{{employee_id}}</strong></p>
  <p>{{address}}</p>
  <p>Phone: {{phone_number}}</p>
  <p>We welcome you to {{organization_name}} and look forward to a mutually rewarding association.</p>
  <p>With Regards,<br/>HR Manager<br/>Human Resources Department</p>
  <div class="footer">
    <div class="footer-title">{{organization_legal_name_upper}}</div>
    <div>{{organization_footer_address}}</div>
  </div>
</div>`;

const EXPERIENCE_LETTER_BODY = `
<div class="doc-page">
  {{org_logo_block}}
  <div class="header-row">
    <span>{{employee_name}}</span>
    <span>{{issuing_date}}</span>
  </div>
  <p class="subject">EXPERIENCE LETTER</p>
  <p>To Whom It May Concern,</p>
  <p>This is to certify that <strong>{{employee_name}}</strong> (Employee ID: <strong>{{employee_id}}</strong>) was employed with <strong>{{organization_legal_name}}</strong> as <strong>{{designation}}</strong> in the {{department}} department from <strong>{{joining_date}}</strong> to <strong>{{last_working_day}}</strong>.</p>
  <p>During their tenure with us, they performed their duties with dedication, sincerity, and professionalism. We found their conduct and character to be satisfactory.</p>
  <p>We wish them success in all future endeavors.</p>
  <p>Issued on: <strong>{{issuing_date}}</strong></p>
  <p>With Regards,<br/>HR Manager<br/>Human Resources Department</p>
  <div class="footer">
    <div class="footer-title">{{organization_legal_name_upper}}</div>
    <div>{{organization_footer_address}}</div>
  </div>
</div>`;

const APPOINTMENT_LETTER_BODY = `
<div class="doc-page">
  {{org_logo_block}}
  <div class="header-row">
    <span>{{employee_name}}</span>
    <span>{{issuing_date}}</span>
  </div>
  <p class="subject">LETTER OF APPOINTMENT</p>
  <p>Dear {{employee_name}},</p>
  <p>Further to your acceptance of our offer, we are pleased to confirm your appointment with <strong>{{organization_legal_name}}</strong> as <strong>{{designation}}</strong> in the {{department}} department with effect from <strong>{{joining_date}}</strong>.</p>
  <p>You will be based at our <strong>{{branch}}</strong> location and your Employee ID is <strong>{{employee_id}}</strong>.</p>
  <p>Your annual cost to company (CTC) is <strong>{{ctc}}</strong>, payable monthly and subject to statutory deductions as applicable.</p>
  <p>Your appointment is governed by the terms of employment, the code of conduct, and the policies of the company as amended from time to time. You are required to maintain strict confidentiality of all proprietary information accessed during your employment.</p>
  <p>Either party may terminate this appointment by serving the notice period prescribed in the applicable policy.</p>
  <p>{{address}}</p>
  <p>Phone: {{phone_number}}</p>
  <p>We look forward to your valuable contribution to {{organization_name}}.</p>
  <p>With Regards,<br/>HR Manager<br/>Human Resources Department</p>
  <div class="footer">
    <div class="footer-title">{{organization_legal_name_upper}}</div>
    <div>{{organization_footer_address}}</div>
  </div>
</div>`;

const NDA_BODY = `
<div class="doc-page">
  {{org_logo_block}}
  <div class="header-row">
    <span>{{employee_name}}</span>
    <span>{{issuing_date}}</span>
  </div>
  <p class="subject">NON-DISCLOSURE AGREEMENT</p>
  <p>This Non-Disclosure Agreement is entered into on <strong>{{issuing_date}}</strong> between <strong>{{organization_legal_name}}</strong> (the &quot;Company&quot;) and <strong>{{employee_name}}</strong> (Employee ID: <strong>{{employee_id}}</strong>), presently engaged as <strong>{{designation}}</strong> in the {{department}} department.</p>
  <p><strong>1. Confidential Information.</strong> Confidential Information means all technical, business, client, financial, and personnel information of the Company disclosed to or accessed by the Employee, in any form, whether or not marked as confidential.</p>
  <p><strong>2. Obligations.</strong> The Employee shall keep all Confidential Information in strict confidence, use it solely for the performance of assigned duties, and shall not disclose it to any third party without the prior written consent of the Company.</p>
  <p><strong>3. Return of Materials.</strong> Upon separation, or earlier on request, the Employee shall return or securely destroy all documents, devices, and copies containing Confidential Information.</p>
  <p><strong>4. Survival.</strong> The obligations under this Agreement survive the termination of employment and continue for so long as the information remains confidential.</p>
  <p><strong>5. Breach.</strong> Any breach may result in disciplinary action and such legal remedies as are available to the Company under applicable law.</p>
  <p>Acknowledged and accepted:</p>
  <p>{{employee_name}}<br/>{{address}}<br/>Phone: {{phone_number}}</p>
  <p>For {{organization_name}},<br/>HR Manager<br/>Human Resources Department</p>
  <div class="footer">
    <div class="footer-title">{{organization_legal_name_upper}}</div>
    <div>{{organization_footer_address}}</div>
  </div>
</div>`;

type SeedDocumentKind = 'offer' | 'appointment' | 'experience' | 'nda';

const BODY_BY_KIND: Record<SeedDocumentKind, string> = {
  offer: OFFER_LETTER_BODY,
  appointment: APPOINTMENT_LETTER_BODY,
  experience: EXPERIENCE_LETTER_BODY,
  nda: NDA_BODY,
};

/** Seed ids follow `<prefix>-t1..t4`; the suffix is the fallback when no name is supplied. */
const KIND_BY_ID_SUFFIX: Record<string, SeedDocumentKind> = {
  '1': 'offer',
  '2': 'appointment',
  '3': 'experience',
  '4': 'nda',
};

function resolveKind(templateId: string, templateName?: string): SeedDocumentKind {
  const name = (templateName ?? '').toLowerCase();
  if (name.includes('experience') || name.includes('relieving')) return 'experience';
  if (name.includes('appointment')) return 'appointment';
  if (name.includes('nda') || name.includes('non-disclosure')) return 'nda';
  if (name.includes('offer')) return 'offer';

  const suffix = /-t(\d+)\b/.exec(templateId)?.[1];
  return (suffix && KIND_BY_ID_SUFFIX[suffix]) || 'offer';
}

export function getDocumentOrgMeta(organizationId: string): DocumentOrgMeta | null {
  const meta = metaByOrg[organizationId];
  if (meta) return meta;
  const org = getOrganizationById(organizationId);
  if (!org) return null;
  return {
    legalName: org.legalName,
    footerAddress: org.headquarters,
  };
}

function buildTemplateHtml(templateId: string, templateName?: string): string {
  return wrapDocument(BODY_BY_KIND[resolveKind(templateId, templateName)]);
}

/** Seed HTML templates keyed by org — body per document kind, org footer resolved at generate time. */
export function getSeedTemplateContent(
  organizationId: string,
  templateId: string,
  templateName?: string,
): string | undefined {
  if (!getDocumentOrgMeta(organizationId) && !getOrganizationById(organizationId)) {
    return undefined;
  }
  return buildTemplateHtml(templateId, templateName);
}
