import orgStatutoryJson from '@/shared/mock/orgStatutoryIdentifiers.json';

export type OrgPtLocationIdentifiers = {
  establishmentId: string;
  registrationDate: string;
};

export type OrgStatutoryIdentifiers = {
  incomeTax: {
    pan: string;
    tan: string;
    tanCircleNumber: string;
    citLocation: string;
  };
  pf: {
    registrationNumber: string;
    registrationDate: string;
  };
  esi: {
    registrationNumber: string;
    registrationDate: string;
  };
  pt: Record<string, OrgPtLocationIdentifiers>;
};

export const defaultOrgStatutoryOrganizationId = orgStatutoryJson.defaultOrganizationId;

export function getOrgStatutoryIdentifiers(
  organizationId: string = defaultOrgStatutoryOrganizationId,
): OrgStatutoryIdentifiers | undefined {
  return orgStatutoryJson.organizations[
    organizationId as keyof typeof orgStatutoryJson.organizations
  ] as OrgStatutoryIdentifiers | undefined;
}

export function getOrgPtLocationIdentifiers(
  organizationId: string,
  stateId: string,
): OrgPtLocationIdentifiers | undefined {
  return getOrgStatutoryIdentifiers(organizationId)?.pt[stateId];
}
