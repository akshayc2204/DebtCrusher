import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function getEmiIncomeHealth(monthlyEmi, monthlyIncome) {
  const income = Number(monthlyIncome) || 0;
  const emi = Number(monthlyEmi) || 0;
  const percent = income > 0 ? Math.round((emi / income) * 100) : 0;

  if (income <= 0) {
    return {
      percent,
      level: 'missing-income',
      label: 'Add income',
      message: 'Add monthly income so DebtCrusher can check whether your EMI load is healthy.',
    };
  }

  if (percent <= 30) {
    return {
      percent,
      level: 'comfortable',
      label: 'Comfortable',
      message: 'Your EMI load is comfortable. You may have room for savings and extra debt payments.',
    };
  }

  if (percent <= 40) {
    return {
      percent,
      level: 'okay',
      label: 'Okay',
      message: 'Your EMI load is okay, but keep essentials, savings, and emergencies protected before adding extra payments.',
    };
  }

  return {
    percent,
    level: 'high',
    label: 'Needs attention',
    message: 'Your EMIs are above the safer 30-40% range. Avoid new loans, keep extra payments conservative, and consider reducing EMI load where possible.',
  };
}
