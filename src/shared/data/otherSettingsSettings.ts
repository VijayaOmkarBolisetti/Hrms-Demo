import otherSettingsJson from '@/shared/mock/otherSettingsSettings.json';
import { formatPayGroupsCopy } from './payGroupsSettings';

export type PayslipSettings = typeof otherSettingsJson.payslipDefaults;
export type FullAndFinalSettings = typeof otherSettingsJson.fullAndFinalDefaults;
export type MiscSettings = typeof otherSettingsJson.miscDefaults;

export const otherSettingsCopy = otherSettingsJson.copy;
export const otherSettingsPayslipDefaults = otherSettingsJson.payslipDefaults;
export const otherSettingsFullAndFinalDefaults = otherSettingsJson.fullAndFinalDefaults;
export const otherSettingsMiscDefaults = otherSettingsJson.miscDefaults;
export const otherSettingsBodyToggleOptions = otherSettingsJson.bodyToggleOptions;
export const otherSettingsPayslipFieldLabels = otherSettingsJson.payslipFieldLabels;
export const otherSettingsPayRegisterFields = otherSettingsJson.payRegisterFields;
export const otherSettingsFullAndFinalToggleOptions = otherSettingsJson.fullAndFinalToggleOptions;
export const otherSettingsTemplateOptions = otherSettingsJson.templateOptions;
export const otherSettingsLogoAlignmentOptions = otherSettingsJson.logoAlignmentOptions;
export const otherSettingsAddressVisibilityOptions = otherSettingsJson.addressVisibilityOptions;
export const otherSettingsHraPeriodOptions = otherSettingsJson.hraPeriodOptions;
export const otherSettingsNetPayableBasisOptions = otherSettingsJson.netPayableBasisOptions;
export const otherSettingsComponentRoundingOptions = otherSettingsJson.componentRoundingOptions;
export const otherSettingsMiscDrawerRoundingOptions = otherSettingsJson.miscDrawerRoundingOptions;
export const otherSettingsSeparatePaymentOptions = otherSettingsJson.separatePaymentOptions;
export const otherSettingsDisplayValues = otherSettingsJson.displayValues;

export function formatOtherSettingsCopy(
  template: string,
  vars: Record<string, string | number>,
) {
  return formatPayGroupsCopy(template, vars);
}

export function getPayslipTemplateLabel(value: string) {
  return otherSettingsDisplayValues.templateLabels[
    value as keyof typeof otherSettingsDisplayValues.templateLabels
  ] ?? value;
}

export function getLogoAlignmentLabel(value: string) {
  return otherSettingsDisplayValues.logoAlignmentLabels[
    value as keyof typeof otherSettingsDisplayValues.logoAlignmentLabels
  ] ?? value;
}

export function getAddressVisibilityLabel(value: string) {
  return otherSettingsDisplayValues.addressVisibilityLabels[
    value as keyof typeof otherSettingsDisplayValues.addressVisibilityLabels
  ] ?? value;
}

export function getHraPeriodLabel(value: string) {
  return otherSettingsDisplayValues.hraPeriodLabels[
    value as keyof typeof otherSettingsDisplayValues.hraPeriodLabels
  ] ?? value;
}
