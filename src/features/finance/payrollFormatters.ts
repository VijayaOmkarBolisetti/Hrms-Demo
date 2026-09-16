import { formatAmount, formatCurrencyAmount } from '@/shared/data';

export function formatInrPlain(amount: number) {
  return formatCurrencyAmount(amount, formatAmount(amount));
}

export type PayrollCurrencyId = 'inr' | 'usd';

export function formatPayrollDisplay(
  amountInr: number,
  currency: PayrollCurrencyId,
  exchangeRate: number,
) {
  if (currency === 'usd') {
    const usd = amountInr / exchangeRate;
    return `USD ${usd.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }
  return formatInrPlain(amountInr);
}
