import moduleJson from '@/shared/mock/organizationsModule.json';
import type { OnboardingTaskStatus } from './organizationsModule';

export type OnboardingConfig = typeof moduleJson.onboardingConfig;

export function getOnboardingConfig(): OnboardingConfig {
  return moduleJson.onboardingConfig;
}

export function getOnboardingStatusOrder(): OnboardingTaskStatus[] {
  return getOnboardingConfig().statusOrder as OnboardingTaskStatus[];
}

export function onboardingStatusCopyKey(
  id: OnboardingTaskStatus,
): 'notInitiated' | 'inProgress' | 'completed' | 'skipped' {
  if (id === 'Not Initiated') return 'notInitiated';
  if (id === 'In Progress') return 'inProgress';
  if (id === 'Completed') return 'completed';
  return 'skipped';
}
