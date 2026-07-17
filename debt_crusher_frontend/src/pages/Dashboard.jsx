import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarClock,
  Check,
  CircleHelp,
  IndianRupee,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  WalletCards,
  X,
} from 'lucide-react';
import { calculatePayoff } from '../lib/calculator';
import {
  archiveLoan,
  createLoan,
  listLoans,
  updateLoan,
} from '../lib/debtcrusherApi';
import { getEmiIncomeHealth } from '../lib/utils';
import { useAuth } from '../hooks/useAuth';

const createBlankLoan = () => ({
  name: '',
  balance: '',
  annual_rate: '',
  tenure_years: '',
  tenure_months: '0',
  min_payment: '',
});

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatLakhs = (value) => `₹${((Number(value) || 0) / 100000).toFixed(1)}L`;
const toNumber = (value) => Number(value) || 0;
const EXTRA_PAYMENT_LIMIT = 100000;

function formatTenure(months) {
  if (!Number.isFinite(months) || months <= 0) return 'Not payable';
  const roundedMonths = Math.ceil(months);
  const years = Math.floor(roundedMonths / 12);
  const remainingMonths = roundedMonths % 12;
  const parts = [];

  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (remainingMonths > 0) parts.push(`${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`);
  return parts.length ? parts.join(' ') : '0 months';
}

function calculateEmi(balance, annualRate, tenureMonths) {
  const amount = toNumber(balance);
  const months = toNumber(tenureMonths);
  const monthlyRate = toNumber(annualRate) / 100 / 12;

  if (amount <= 0 || months <= 0) return 0;
  if (monthlyRate <= 0) return amount / months;

  const factor = Math.pow(1 + monthlyRate, months);
  return (amount * monthlyRate * factor) / (factor - 1);
}

function estimateTenureMonths(balance, annualRate, emi) {
  const amount = toNumber(balance);
  const payment = toNumber(emi);
  const monthlyRate = toNumber(annualRate) / 100 / 12;

  if (amount <= 0 || payment <= 0) return 0;
  if (monthlyRate <= 0) return amount / payment;
  if (payment <= amount * monthlyRate) return Number.POSITIVE_INFINITY;

  return -Math.log(1 - (amount * monthlyRate) / payment) / Math.log(1 + monthlyRate);
}

function loanTenureLabel(loan) {
  return formatTenure(toNumber(loan.tenure_months) || estimateTenureMonths(loan.balance, loan.annual_rate, loan.monthly_emi || loan.min_payment));
}

function formTenureLabel(form) {
  const enteredTenureMonths = toNumber(form.tenure_years) * 12 + toNumber(form.tenure_months);
  if (enteredTenureMonths > 0) return formatTenure(enteredTenureMonths);
  if (!form.balance && !form.annual_rate && !form.min_payment) return 'Enter loan details';
  return formatTenure(estimateTenureMonths(form.balance, form.annual_rate, form.min_payment));
}

function rateStyle(rate) {
  if (rate >= 24) return { pill: 'bg-[#fff0f0] text-[#a80000]', bar: 'bg-[#d76a6a]', border: 'border-[#805252]' };
  if (rate >= 15) return { pill: 'bg-[#fff5df] text-[#9b5d00]', bar: 'bg-[#d6b756]', border: 'border-[#6d6237]' };
  return { pill: 'bg-[#eefbe8] text-[#2d7c19]', bar: 'bg-[#88dfa0]', border: 'border-[#536b56]' };
}

function getUserName(user) {
  return [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'there';
}

function PayoffRing({ percent, title, value, caption, details = [], helperText, accent = '#a9efbf' }) {
  const safePercent = Math.min(100, Math.max(0, percent));

  return (
    <section className="rounded-[8px] border border-[#3b4038] bg-[#20231e] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.18)]">
      <div className="mb-4 flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          {helperText && <p className="mt-1 text-sm leading-5 text-[#aeb4a8]">{helperText}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[8px] border border-[#353a33] bg-[#171a16] px-3 py-2">
            <p className="text-xs text-[#aeb4a8]">Time saved</p>
            <p className="mt-1 text-base font-semibold text-white">{value}</p>
          </div>
          <div className="rounded-[8px] border border-[#353a33] bg-[#171a16] px-3 py-2">
            <p className="text-xs text-[#aeb4a8]">Speed boost</p>
            <p className="mt-1 text-base font-semibold text-[#9ee8b5]">{safePercent}% faster</p>
          </div>
        </div>
      </div>
      <div
        className="mx-auto flex h-36 w-36 items-center justify-center rounded-full p-3"
        style={{ background: `conic-gradient(${accent} ${safePercent * 3.6}deg, #34372f 0deg)` }}
      >
        <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#191b18] text-center">
          <strong className="text-2xl text-white">{safePercent}%</strong>
          <span className="mt-1 max-w-20 text-xs leading-4 text-[#c7c9bd]">{caption}</span>
        </div>
      </div>
      <div className="mt-5 grid gap-3">
        {details.map((item) => (
          <div key={item.label} className="rounded-[8px] border border-[#353a33] bg-[#171a16] px-3 py-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#aeb4a8]">{item.label}</p>
            <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StrategyCard({
  result,
  selected,
  recommended,
  accentClass,
  algorithm,
  actionText,
  onSelect,
  interestSaved,
  monthsSaved,
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rounded-[8px] border bg-[#20231e] text-left transition hover:-translate-y-0.5 hover:border-[#8c9486] ${
        selected ? 'border-[#b8f6c7] shadow-[0_0_0_1px_rgba(184,246,199,0.24)]' : recommended ? 'border-[#7b6b24]' : 'border-[#4f534a]'
      }`}
    >
      <div className={`rounded-t-[8px] px-5 py-4 ${accentClass}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold text-[#111510]">{result.label}</h3>
            <p className="mt-1 flex items-center gap-2 text-sm text-[#203324]">
              {algorithm}
              <CircleHelp className="h-4 w-4" title={actionText} />
            </p>
          </div>
          {selected && (
            <span className="flex items-center gap-1 rounded-full bg-[#eaf8df] px-3 py-1 text-xs font-semibold text-[#22561d]">
              <Check className="h-3.5 w-3.5" />
              Selected
            </span>
          )}
          {!selected && recommended && (
            <span className="rounded-full bg-[#fff6d3] px-3 py-1 text-xs font-semibold text-[#6e5209]">Recommended</span>
          )}
        </div>
      </div>
      <div className="space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border-r border-[#3d4138] pr-4">
            <p className="text-sm text-[#b8b9af]">Debt-free date</p>
            <p className="mt-1 text-xl font-semibold text-white">{result.payoff_months ? format(result.payoff_date, 'MMM yyyy') : '-'}</p>
          </div>
          <div>
            <p className="text-sm text-[#b8b9af]">Extra saves</p>
            <p className="mt-1 text-xl font-semibold text-white">{formatCurrency(interestSaved)}</p>
            <p className="text-sm text-[#9ee8b5]">{monthsSaved} months earlier</p>
          </div>
        </div>
        <div className="grid gap-3 rounded-[8px] border border-[#353a33] bg-[#171a16] p-4 text-sm text-[#dce6d7]">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#aeb4a8]">You finish in</span>
            <strong className="text-right text-white">{formatTenure(result.payoff_months)}</strong>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#aeb4a8]">Total interest</span>
            <strong className="text-right text-white">{formatCurrency(result.total_interest)}</strong>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#aeb4a8]">Total paid</span>
            <strong className="text-right text-white">{formatCurrency(result.total_paid)}</strong>
          </div>
        </div>
        <div className="rounded-[8px] border border-[#353a33] bg-[#171a16] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9ee8b5]">Simple rule</p>
          <p className="mt-2 text-sm leading-6 text-[#dce6d7]">{actionText}</p>
        </div>
        <span
          className={`block rounded-[8px] border py-3 text-center text-sm font-semibold uppercase tracking-[0.12em] ${
            selected ? 'border-[#b8f6c7] bg-[#b8f6c7] text-[#102415]' : 'border-[#565b51] text-[#f0f3e8]'
          }`}
        >
          {selected ? 'Deselect path' : 'Select path'}
        </span>
      </div>
    </button>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { logout, updateIncome, user } = useAuth();
  const loanFormRef = useRef(null);
  const themeButtonRef = useRef(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [extraPayment, setExtraPayment] = useState(2000);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [incomeStatus, setIncomeStatus] = useState('');
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [editingLoanId, setEditingLoanId] = useState(null);
  const [loanForm, setLoanForm] = useState(createBlankLoan);
  const [loanFormKey, setLoanFormKey] = useState(0);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('debtcrusher_theme') || 'default');
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [themeMenuPosition, setThemeMenuPosition] = useState({ top: 0, left: 0 });

  const themeOptions = [
    { value: 'default', label: 'Default theme', icon: Sparkles },
    { value: 'dark', label: 'Dark theme', icon: Moon },
    { value: 'light', label: 'Light theme', icon: Sun },
  ];
  const ActiveThemeIcon = themeOptions.find((option) => option.value === theme)?.icon || Sparkles;

  useEffect(() => {
    setMonthlyIncome(Number(user?.monthly_income) || 0);
    setIncomeStatus('');
  }, [user?.id, user?.monthly_income]);

  useEffect(() => {
    if (!user?.id) return;
    const savedExtraPayment = Number(localStorage.getItem(`debtcrusher_extra_payment_${user.id}`));
    setExtraPayment(Number.isFinite(savedExtraPayment) && savedExtraPayment >= 0 ? savedExtraPayment : 2000);
  }, [user?.id]);

  useEffect(() => {
    let isMounted = true;

    async function loadLoans() {
      if (!user?.id) return;
      setLoading(true);
      setError('');

      try {
        const activeLoans = await listLoans(user.id);

        if (!isMounted) return;
        setLoans(activeLoans);
      } catch (loadError) {
        console.error(loadError);
        if (isMounted) {
          setError('Could not load Directus data. Check public permissions for loans.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadLoans();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const totalDebt = useMemo(() => loans.reduce((sum, loan) => sum + toNumber(loan.balance), 0), [loans]);
  const minimumMonthly = useMemo(() => loans.reduce((sum, loan) => sum + toNumber(loan.monthly_emi || loan.min_payment), 0), [loans]);

  const { baseAvalanche, baseSnowball, avalanche, snowball } = useMemo(() => {
    const cleanLoans = loans.map((loan) => ({
      ...loan,
      balance: toNumber(loan.balance),
      annual_rate: toNumber(loan.annual_rate),
      min_payment: toNumber(loan.monthly_emi || loan.min_payment),
    }));
    const avalancheBase = { ...calculatePayoff(cleanLoans, 'avalanche', 0), label: 'Finish High Interest Loan First' };
    const snowballBase = { ...calculatePayoff(cleanLoans, 'snowball', 0), label: 'Finish Small Loans First' };

    return {
      baseAvalanche: avalancheBase,
      baseSnowball: snowballBase,
      avalanche: { ...calculatePayoff(cleanLoans, 'avalanche', extraPayment), label: 'Finish High Interest Loan First' },
      snowball: { ...calculatePayoff(cleanLoans, 'snowball', extraPayment), label: 'Finish Small Loans First' },
    };
  }, [loans, extraPayment]);

  const hasLoans = loans.length > 0;
  const userName = getUserName(user);
  const isAvalancheWinner = avalanche.total_interest <= snowball.total_interest;
  const winner = isAvalancheWinner ? avalanche : snowball;
  const recommendedBaseline = isAvalancheWinner ? baseAvalanche : baseSnowball;
  const selectedResult = selectedStrategy === 'avalanche' ? avalanche : selectedStrategy === 'snowball' ? snowball : winner;
  const selectedBaseline = selectedStrategy === 'avalanche' ? baseAvalanche : selectedStrategy === 'snowball' ? baseSnowball : recommendedBaseline;
  const selectedLabel = selectedStrategy === 'avalanche' ? 'Finish High Interest Loan First' : selectedStrategy === 'snowball' ? 'Finish Small Loans First' : 'No path selected';
  const strategyInterestSaved = Math.abs(avalanche.total_interest - snowball.total_interest);
  const strategyMonthsSaved = Math.abs(avalanche.payoff_months - snowball.payoff_months);
  const hasStrategyDifference = strategyInterestSaved > 1 || strategyMonthsSaved > 0;
  const strategyDifferenceText = !hasLoans
    ? 'Add loans to compare Avalanche and Snowball.'
    : hasStrategyDifference
      ? `${winner.label} is better by ${formatCurrency(strategyInterestSaved)} and ${strategyMonthsSaved} months.`
      : extraPayment > 0
        ? 'Both paths are giving the same result with your current loans. This can happen when the same loan is naturally paid first in both methods.'
        : 'Both paths match right now. Add an extra monthly payment to see how Avalanche and Snowball behave differently.';
  const interestSaved = Math.max(0, selectedBaseline.total_interest - selectedResult.total_interest);
  const monthsSaved = Math.max(0, selectedBaseline.payoff_months - selectedResult.payoff_months);
  const avalancheInterestSaved = Math.max(0, baseAvalanche.total_interest - avalanche.total_interest);
  const snowballInterestSaved = Math.max(0, baseSnowball.total_interest - snowball.total_interest);
  const avalancheMonthsSaved = Math.max(0, baseAvalanche.payoff_months - avalanche.payoff_months);
  const snowballMonthsSaved = Math.max(0, baseSnowball.payoff_months - snowball.payoff_months);
  const interestDifference = Math.abs(avalanche.total_interest - snowball.total_interest);
  const payoffMonthDifference = Math.abs(avalanche.payoff_months - snowball.payoff_months);
  const totalPaidDifference = Math.abs(avalanche.total_paid - snowball.total_paid);
  const payoffPercent = hasLoans && selectedBaseline.payoff_months > 0
    ? Math.min(100, Math.max(0, Math.round((monthsSaved / selectedBaseline.payoff_months) * 100)))
    : 0;
  const payoffProgressDetails = hasLoans
    ? [
        {
          label: 'With extra payment',
          value: `${format(selectedResult.payoff_date, 'MMM yyyy')} (${formatTenure(selectedResult.payoff_months)})`,
        },
        {
          label: 'Without extra payment',
          value: `${format(selectedBaseline.payoff_date, 'MMM yyyy')} (${formatTenure(selectedBaseline.payoff_months)})`,
        },
        {
          label: 'Time saved',
          value: monthsSaved > 0 ? `${formatTenure(monthsSaved)} earlier` : 'No time saved yet',
        },
      ]
    : [
        {
          label: 'What it shows',
          value: 'Add loans to see how extra monthly payments shorten your payoff timeline.',
        },
      ];
  const incomeAfterEmi = Math.max(0, monthlyIncome - minimumMonthly);
  const emiIncomeHealth = getEmiIncomeHealth(minimumMonthly, monthlyIncome);
  const emiIncomePercent = emiIncomeHealth.percent;
  const suggestedExtraPayment = monthlyIncome > 0
    ? Math.max(0, Math.floor((incomeAfterEmi * 0.25) / 500) * 500)
    : 0;
  const budgetStatus = emiIncomeHealth.message;
  const focusLoan = useMemo(() => {
    const activeLoans = loans
      .map((loan) => ({
        ...loan,
        balance: toNumber(loan.balance),
        annual_rate: toNumber(loan.annual_rate),
      }))
      .filter((loan) => loan.balance > 0);

    if (!activeLoans.length) return null;
    if ((selectedStrategy || winner.strategy) === 'snowball') {
      return activeLoans.sort((a, b) => a.balance - b.balance || b.annual_rate - a.annual_rate)[0];
    }
    return activeLoans.sort((a, b) => b.annual_rate - a.annual_rate || b.balance - a.balance)[0];
  }, [loans, selectedStrategy, winner.strategy]);

  const handleThemeChange = (nextTheme) => {
    setTheme(nextTheme);
    localStorage.setItem('debtcrusher_theme', nextTheme);
    setShowThemeMenu(false);
  };

  const handleThemeButtonClick = () => {
    const rect = themeButtonRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 124;
      const menuHeight = 48;
      const left = Math.min(Math.max(8, rect.right - menuWidth), window.innerWidth - menuWidth - 8);
      const top = rect.bottom + menuHeight + 8 > window.innerHeight
        ? Math.max(8, rect.top - menuHeight - 8)
        : rect.bottom + 8;

      setThemeMenuPosition({ top, left });
    }

    setShowThemeMenu((isOpen) => !isOpen);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleExtraPaymentChange = async (value) => {
    const limitedValue = Math.min(Math.max(toNumber(value), 0), EXTRA_PAYMENT_LIMIT);
    setExtraPayment(limitedValue);
    if (user?.id) {
      localStorage.setItem(`debtcrusher_extra_payment_${user.id}`, String(limitedValue));
    }
  };

  const handleIncomeChange = (value) => {
    setMonthlyIncome(value);
    setIncomeStatus('Unsaved income');
  };

  const handleSaveIncome = async () => {
    setIncomeStatus('Saving income...');
    try {
      await updateIncome(monthlyIncome);
      setIncomeStatus('Income saved to your profile.');
    } catch (incomeError) {
      console.error(incomeError);
      setIncomeStatus('Could not save income. Check Directus user permissions.');
    }
  };

  const openCreateLoan = () => {
    setEditingLoanId(null);
    setLoanForm(createBlankLoan());
    setLoanFormKey((key) => key + 1);
    setShowLoanForm(true);
  };

  const openEditLoan = (loan) => {
    setEditingLoanId(loan.id);
    setLoanFormKey((key) => key + 1);
    setLoanForm({
      name: loan.name,
      balance: loan.balance,
      annual_rate: loan.annual_rate,
      tenure_years: loan.tenure_months ? String(Math.floor(toNumber(loan.tenure_months) / 12)) : '',
      tenure_months: loan.tenure_months ? String(toNumber(loan.tenure_months) % 12) : '0',
      min_payment: loan.monthly_emi || loan.min_payment,
    });
    setShowLoanForm(true);
  };

  useEffect(() => {
    if (!showLoanForm) return;
    window.setTimeout(() => {
      loanFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }, [showLoanForm, loanFormKey]);

  const updateLoanForm = (updates, shouldRecalculateEmi = false) => {
    setLoanForm((current) => {
      const next = { ...current, ...updates };
      if (shouldRecalculateEmi) {
        const tenureMonths = toNumber(next.tenure_years) * 12 + toNumber(next.tenure_months);
        const emi = calculateEmi(next.balance, next.annual_rate, tenureMonths);
        next.min_payment = emi > 0 ? String(Math.round(emi)) : next.min_payment;
      }
      return next;
    });
  };

  const handleSaveLoan = async (event) => {
    event.preventDefault();

    const payload = {
      name: loanForm.name.trim(),
      balance: toNumber(loanForm.balance),
      annual_rate: toNumber(loanForm.annual_rate),
      monthly_emi: toNumber(loanForm.min_payment),
      tenure_months: toNumber(loanForm.tenure_years) * 12 + toNumber(loanForm.tenure_months),
      is_active: true,
    };

    if (!payload.name || payload.balance <= 0 || payload.monthly_emi <= 0) {
      setError('Loan name, loan amount, and monthly EMI are required.');
      return;
    }

    try {
      if (editingLoanId) {
        const updated = await updateLoan(editingLoanId, payload);
        setLoans((current) => current.map((loan) => (loan.id === editingLoanId ? updated : loan)));
      } else {
        const created = await createLoan(payload, loans.length + 1, user.id);
        setLoans((current) => [...current, created]);
      }

      setShowLoanForm(false);
      setEditingLoanId(null);
      setLoanForm(createBlankLoan());
      setLoanFormKey((key) => key + 1);
      setError('');
    } catch (saveError) {
      console.error(saveError);
      const message = saveError?.errors?.[0]?.message || saveError?.message || 'Could not save loan.';
      setError(`Could not save loan. ${message}`);
    }
  };

  const handleArchiveLoan = async (loanId) => {
    try {
      await archiveLoan(loanId);
      setLoans((current) => current.filter((loan) => loan.id !== loanId));
    } catch (archiveError) {
      console.error(archiveError);
      setError('Could not archive loan in Directus.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#10120f] text-[#dedbd2]">
        Loading DebtCrusher from Directus...
      </div>
    );
  }

  return (
    <main className={`debt-theme-${theme} min-h-dvh bg-[#10120f] text-[#f6f3ea] lg:h-dvh lg:overflow-hidden`}>
      <div className="grid min-h-dvh grid-cols-1 lg:h-full lg:min-h-0 lg:grid-cols-[280px_minmax(0,1fr)] lg:overflow-hidden">
        <aside className="border-b border-[#30342e] bg-[#1c201b] lg:scrollbar-hide lg:max-h-none lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="flex flex-col gap-4 px-3 py-4 sm:px-4 sm:py-5 lg:min-h-full lg:gap-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#1f8a5b] text-white">
                  <WalletCards className="h-5 w-5" />
                </div>
              <div>
                <h1 className="text-lg font-semibold text-white">DebtCrusher</h1>
                <p className="text-xs text-[#aeb4a8]">Hi, {userName}</p>
              </div>
            </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="relative">
                  <button
                    ref={themeButtonRef}
                    type="button"
                    onClick={handleThemeButtonClick}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#41493f] bg-[#171a16] text-[#dce6d7] transition hover:bg-[#252b24] sm:h-10 sm:w-10"
                    aria-label="Change application theme"
                    title="Change theme"
                  >
                    <ActiveThemeIcon className="h-4 w-4" />
                  </button>
                  {showThemeMenu && (
                    <div
                      className="fixed z-[80] flex gap-1 rounded-full border border-[#41493f] bg-[#171a16] p-1 shadow-[0_12px_30px_rgba(0,0,0,0.28)]"
                      style={{ top: themeMenuPosition.top, left: themeMenuPosition.left }}
                    >
                      {themeOptions.map((option) => {
                        const Icon = option.icon;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleThemeChange(option.value)}
                            className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                              theme === option.value ? 'bg-[#a9efbf] text-[#102415]' : 'text-[#dce6d7] hover:bg-[#252b24]'
                            }`}
                            aria-label={option.label}
                            title={option.label}
                          >
                            <Icon className="h-4 w-4" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#41493f] bg-[#171a16] text-[#dce6d7] transition hover:bg-[#252b24] sm:h-10 sm:w-10"
                  aria-label="Open profile"
                  title="Profile"
                >
                  <UserRound className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#41493f] bg-[#171a16] text-[#dce6d7] transition hover:bg-[#252b24] sm:h-10 sm:w-10"
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </header>

            <section className="rounded-[8px] border border-[#30342e] bg-[#171a16] p-4 lg:border-0 lg:bg-transparent lg:p-0">
              <p className="text-sm text-[#b8bdb2]">Total debt</p>
              <p className="mt-1 text-2xl font-semibold text-white sm:text-4xl">{formatLakhs(totalDebt)}</p>
              <p className="mt-2 text-sm text-[#b8bdb2]">{loans.length} active loans</p>
            </section>

            {error && <p className="rounded-[8px] bg-[#3d1d1d] px-4 py-3 text-sm text-[#ffd6d6]">{error}</p>}

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#aeb4a8]">Loans</h2>
                <button type="button" onClick={openCreateLoan} className="rounded-[8px] border border-[#4d574b] p-2 text-white hover:bg-[#252b24]">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-1 lg:block lg:space-y-3 lg:overflow-visible lg:pb-0">
                {loans.map((loan) => {
                  const rate = toNumber(loan.annual_rate);
                  const styles = rateStyle(rate);

                  return (
                    <article key={loan.id} className={`min-w-[240px] rounded-[8px] border ${styles.border} bg-[#232721] p-3 lg:min-w-0`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-white">{loan.name}</h3>
                          <p className="mt-1 text-lg font-semibold text-white">{formatCurrency(loan.balance)}</p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${styles.pill}`}>{rate}%</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#b8bdb2]">
                        <span className="truncate">{loanTenureLabel(loan)}</span>
                        <span className="shrink-0">{formatCurrency(loan.monthly_emi || loan.min_payment)}/mo</span>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button type="button" onClick={() => openEditLoan(loan)} className="flex flex-1 items-center justify-center rounded-[8px] border border-[#41493f] py-2 text-[#dce6d7] hover:bg-[#2b3129]">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => handleArchiveLoan(loan.id)} className="flex flex-1 items-center justify-center rounded-[8px] border border-[#5a3838] py-2 text-[#ffd6d6] hover:bg-[#3d1d1d]">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        </aside>

        <section className="min-w-0 px-3 py-4 sm:px-6 sm:py-5 lg:min-h-0 lg:overflow-y-auto lg:px-7">
          <div className="mx-auto grid max-w-[1240px] gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
            <div className="space-y-6">
              <section className="rounded-[8px] border border-[#343a32] bg-[#1b1f19] p-5">
                <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
                  <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-[#9ee8b5]">
                      <BadgeCheck className="h-4 w-4" />
                      Recommended next step
                    </p>
                    <h2 className="break-words text-xl font-semibold text-white sm:text-3xl">{userName}, you can be debt-free by {hasLoans ? format(selectedResult.payoff_date, 'MMM yyyy') : '-'}</h2>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-[#c7c9bd]">
                      {hasLoans
                        ? `Use ${winner.label}. Pay your normal EMIs, then put ${formatCurrency(extraPayment)} extra toward ${focusLoan?.name || 'your focus loan'} this month.${monthlyIncome ? ` Based on your income, ${formatCurrency(suggestedExtraPayment)} extra looks realistic.` : ''}`
                        : `${userName}, add your first loan and DebtCrusher will tell you which loan to focus on first.`}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-[420px]">
                    <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                      <p className="text-xs text-[#aeb4a8]">Best plan</p>
                      <p className="mt-1 text-lg font-semibold text-white">{winner.label}</p>
                    </div>
                    <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                      <p className="text-xs text-[#aeb4a8]">Interest saved</p>
                      <p className="mt-1 text-lg font-semibold text-white">{formatCurrency(strategyInterestSaved)}</p>
                    </div>
                    <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                      <p className="text-xs text-[#aeb4a8]">Focus loan</p>
                      <p className="mt-1 truncate text-lg font-semibold text-white">{focusLoan?.name || '-'}</p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-[8px] border border-[#343a32] bg-[#1b1f19] p-5">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white sm:text-xl">Plan with your monthly income</h2>
                    <p className="mt-1 text-sm text-[#aeb4a8]">Add your take-home income so DebtCrusher can suggest a realistic extra payment.</p>
                  </div>
                  {suggestedExtraPayment > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExtraPaymentChange(suggestedExtraPayment)}
                      className="w-full rounded-[8px] bg-[#a9efbf] px-4 py-2 text-sm font-semibold text-[#102415] hover:bg-[#bdf8ce] sm:w-auto"
                    >
                      Use {formatCurrency(suggestedExtraPayment)}/mo
                    </button>
                  )}
                </div>
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_2fr]">
                  <label className="text-sm text-[#dce6d7]">
                    Monthly take-home income
                    <input
                      className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]"
                      type="number"
                      value={monthlyIncome || ''}
                      onChange={(event) => handleIncomeChange(toNumber(event.target.value))}
                      onBlur={handleSaveIncome}
                      placeholder="Example: 75000"
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-xs ${incomeStatus.startsWith('Could not') ? 'text-[#efa8a8]' : 'text-[#9ee8b5]'}`}>
                        {incomeStatus || 'Saved separately for your account.'}
                      </span>
                      <button
                        type="button"
                        onClick={handleSaveIncome}
                        className="rounded-[8px] border border-[#4f584d] px-3 py-1.5 text-xs font-semibold text-[#dce6d7] hover:bg-[#252b24]"
                      >
                        Save income
                      </button>
                    </div>
                  </label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                      <p className="text-xs text-[#aeb4a8]">EMIs use</p>
                      <p className="mt-1 text-2xl font-semibold text-white">{monthlyIncome ? `${emiIncomePercent}%` : '-'}</p>
                      <p className="mt-1 text-xs text-[#aeb4a8]">{monthlyIncome ? emiIncomeHealth.label : 'of income'}</p>
                    </div>
                    <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                      <p className="text-xs text-[#aeb4a8]">After EMIs</p>
                      <p className="mt-1 text-2xl font-semibold text-white">{monthlyIncome ? formatCurrency(incomeAfterEmi) : '-'}</p>
                      <p className="mt-1 text-xs text-[#aeb4a8]">left each month</p>
                    </div>
                    <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                      <p className="text-xs text-[#aeb4a8]">Suggested extra</p>
                      <p className="mt-1 text-2xl font-semibold text-white">{monthlyIncome ? formatCurrency(suggestedExtraPayment) : '-'}</p>
                      <p className="mt-1 text-xs text-[#aeb4a8]">25% of remaining income</p>
                    </div>
                  </div>
                </div>
                <p className="mt-4 rounded-[8px] border border-[#3c473b] bg-[#141713] px-4 py-3 text-sm leading-6 text-[#c7c9bd]">
                  {budgetStatus}
                </p>
              </section>

              <section className="rounded-[8px] border border-[#343a32] bg-[#1b1f19] p-5">
                <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row">
                  <div>
                    <h2 className="text-lg font-semibold text-white sm:text-xl">Increase your monthly payment</h2>
                    <p className="mt-1 text-sm text-[#aeb4a8]">Move the slider to see how paying more each month changes your debt-free date.</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-sm text-[#aeb4a8]">New total monthly</p>
                    <p className="text-xl font-semibold text-white sm:text-2xl">{formatCurrency(minimumMonthly + extraPayment)}</p>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-base text-[#dce6d7] sm:text-lg">
                      <IndianRupee className="h-5 w-5 text-[#a9efbf]" />
                      Add extra payment: <strong className="text-[#a9efbf]">{formatCurrency(extraPayment)}/mo</strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={EXTRA_PAYMENT_LIMIT}
                      step="500"
                      value={extraPayment}
                      onChange={(event) => handleExtraPaymentChange(Number(event.target.value))}
                      className="h-2 w-full accent-[#178bff]"
                    />
                    <div className="mt-2 flex justify-between text-xs text-[#aeb4a8]">
                      <span>0</span>
                      <span>{formatCurrency(EXTRA_PAYMENT_LIMIT)}/mo</span>
                    </div>
                  </div>
                  <div className="min-w-0 rounded-[8px] border border-[#3c473b] bg-[#141713] px-5 py-4">
                    <p className="text-sm text-[#aeb4a8]">{selectedStrategy ? 'Selected plan' : 'Recommended plan'}</p>
                    <p className="break-words text-xl font-semibold text-white sm:text-2xl">{selectedStrategy ? selectedLabel : winner.label}</p>
                    <p className="mt-1 text-sm text-[#9ee8b5]">{monthsSaved} months faster with extra</p>
                  </div>
                </div>
              </section>

              {showLoanForm && (
                <form
                  ref={loanFormRef}
                  key={loanFormKey}
                  onSubmit={handleSaveLoan}
                  autoComplete="off"
                  className="rounded-[8px] border border-[#4f534a] bg-[#1b1f19] p-5"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-white">{editingLoanId ? 'Edit loan' : 'Add loan'}</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowLoanForm(false);
                        setEditingLoanId(null);
                        setLoanForm(createBlankLoan());
                        setLoanFormKey((key) => key + 1);
                      }}
                      className="rounded-[8px] p-2 text-white hover:bg-[#2b3129]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="md:col-span-2 text-sm text-[#dce6d7]">
                      What is this loan called?
                      <input className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]" value={loanForm.name} onChange={(event) => updateLoanForm({ name: event.target.value })} />
                    </label>
                    <label className="text-sm text-[#dce6d7]">
                      How much is left?
                      <input className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]" type="number" value={loanForm.balance} onChange={(event) => updateLoanForm({ balance: event.target.value }, true)} />
                    </label>
                    <label className="text-sm text-[#dce6d7]">
                      Interest rate per year
                      <input className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]" type="number" value={loanForm.annual_rate} onChange={(event) => updateLoanForm({ annual_rate: event.target.value }, true)} />
                    </label>
                    <label className="text-sm text-[#dce6d7]">
                      Loan length in years
                      <input className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]" type="number" value={loanForm.tenure_years} onChange={(event) => updateLoanForm({ tenure_years: event.target.value }, true)} />
                    </label>
                    <label className="text-sm text-[#dce6d7]">
                      Extra months
                      <input className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]" type="number" value={loanForm.tenure_months} onChange={(event) => updateLoanForm({ tenure_months: event.target.value }, true)} />
                    </label>
                    <label className="md:col-span-2 text-sm text-[#dce6d7]">
                      Monthly EMI you already pay
                      <input className="mt-2 w-full rounded-[8px] bg-[#10120f] px-4 py-3 text-white outline-none ring-1 ring-[#454b42] focus:ring-[#9ee8b5]" type="number" value={loanForm.min_payment} onChange={(event) => updateLoanForm({ min_payment: event.target.value })} />
                    </label>
                    <p className="md:col-span-2 text-sm text-[#aeb4a8]">Calculated tenure: {formTenureLabel(loanForm)}</p>
                  </div>
                  <button type="submit" className="mt-5 w-full rounded-[8px] bg-[#178a58] px-4 py-3 text-lg font-semibold text-white hover:bg-[#1a9d65]">
                    Save loan
                  </button>
                </form>
              )}

              {!hasLoans && (
                <section className="rounded-[8px] border border-[#4f534a] bg-[#1b1f19] p-6 text-[#dce6d7]">
                  Add your first loan and we will calculate your best payoff plan, debt-free date, and first loan to focus on.
                </section>
              )}

              <section>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="text-xl font-semibold text-white">Path to pay debt</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#4f584d] px-3 py-1 text-sm text-[#dce6d7]">{winner.label} recommended</span>
                    {selectedStrategy && (
                      <button
                        type="button"
                        onClick={() => setSelectedStrategy(null)}
                        className="rounded-full border border-[#4f584d] px-3 py-1 text-sm text-[#dce6d7] hover:bg-[#252b24]"
                      >
                        Deselect path
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <StrategyCard
                    result={avalanche}
                    selected={selectedStrategy === 'avalanche'}
                    recommended={hasLoans && isAvalancheWinner}
                    accentClass="bg-[#a9efbf]"
                    algorithm="Avalanche method"
                    actionText="Pay the EMI on every loan. Put your extra money on the highest-interest loan first. This usually saves the most money."
                    onSelect={() => setSelectedStrategy((current) => (current === 'avalanche' ? null : 'avalanche'))}
                    interestSaved={avalancheInterestSaved}
                    monthsSaved={avalancheMonthsSaved}
                  />
                  <StrategyCard
                    result={snowball}
                    selected={selectedStrategy === 'snowball'}
                    recommended={hasLoans && !isAvalancheWinner}
                    accentClass="bg-[#8b711b]"
                    algorithm="Snowball method"
                    actionText="Pay the EMI on every loan. Put your extra money on the smallest loan first. This gives faster early wins and can feel easier to follow."
                    onSelect={() => setSelectedStrategy((current) => (current === 'snowball' ? null : 'snowball'))}
                    interestSaved={snowballInterestSaved}
                    monthsSaved={snowballMonthsSaved}
                  />
                </div>
              </section>

              <section className="rounded-[8px] border border-[#343a32] bg-[#1b1f19] p-5">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-white">
                      {selectedStrategy ? `${selectedLabel} benefits` : 'Compare both plans'}
                    </h2>
                    <p className="mt-1 text-sm text-[#aeb4a8]">
                      {selectedStrategy
                        ? 'Here is what your chosen plan gives you, compared with the other option.'
                        : 'Pick the plan that feels easiest to follow. DebtCrusher recommends the one that saves more money.'}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#213326] px-3 py-1 text-sm font-semibold text-[#9ee8b5]">
                    {hasStrategyDifference ? `${winner.label} is ahead` : 'Same result right now'}
                  </span>
                </div>
                <div className="grid gap-3 md:hidden">
                  <div className="rounded-[8px] border border-[#353a33] bg-[#171a16] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-white">Finish High Interest Loan First</p>
                      <span className="shrink-0 text-sm text-[#9ee8b5]">{format(avalanche.payoff_date, 'MMM yyyy')}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-[#aeb4a8]">Interest</p>
                        <p className="mt-1 font-semibold text-white">{formatCurrency(avalanche.total_interest)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#aeb4a8]">Best for</p>
                        <p className="mt-1 font-semibold text-white">Saving money</p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-[8px] border border-[#353a33] bg-[#171a16] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-white">Finish Small Loans First</p>
                      <span className="shrink-0 text-sm text-[#9ee8b5]">{format(snowball.payoff_date, 'MMM yyyy')}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-[#aeb4a8]">Interest</p>
                        <p className="mt-1 font-semibold text-white">{formatCurrency(snowball.total_interest)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#aeb4a8]">Best for</p>
                        <p className="mt-1 font-semibold text-white">Quick wins</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                    <thead className="text-[#aeb4a8]">
                      <tr className="border-b border-[#353a33]">
                        <th className="py-3 pr-4 font-medium">Plan</th>
                        <th className="px-4 py-3 font-medium">Debt-free date</th>
                        <th className="px-4 py-3 font-medium">Interest</th>
                        <th className="px-4 py-3 font-medium">Best for</th>
                      </tr>
                    </thead>
                    <tbody className="text-[#dce6d7]">
                      <tr className="border-b border-[#353a33]">
                        <td className="py-4 pr-4 font-semibold text-white">Finish High Interest Loan First</td>
                        <td className="px-4 py-4">{format(avalanche.payoff_date, 'MMM yyyy')}</td>
                        <td className="px-4 py-4">{formatCurrency(avalanche.total_interest)}</td>
                        <td className="px-4 py-4">Saving the most money</td>
                      </tr>
                      <tr>
                        <td className="py-4 pr-4 font-semibold text-white">Finish Small Loans First</td>
                        <td className="px-4 py-4">{format(snowball.payoff_date, 'MMM yyyy')}</td>
                        <td className="px-4 py-4">{formatCurrency(snowball.total_interest)}</td>
                        <td className="px-4 py-4">Getting quick early wins</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-4 text-sm text-[#aeb4a8]">
                  {strategyDifferenceText} Difference: {formatCurrency(interestDifference)} interest and {payoffMonthDifference} months between the two plans.
                </p>
                {selectedStrategy && (
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <div className="rounded-[8px] bg-[#213326] p-4">
                      <p className="text-sm text-[#bfecc8]">Debt-free month</p>
                      <p className="mt-2 text-white">{selectedLabel} reaches debt-free status in {format(selectedResult.payoff_date, 'MMM yyyy')}.</p>
                    </div>
                    <div className="rounded-[8px] bg-[#213326] p-4">
                      <p className="text-sm text-[#bfecc8]">Money saved</p>
                      <p className="mt-2 text-white">Your extra payment saves {formatCurrency(interestSaved)} versus no extra payment.</p>
                    </div>
                    <div className="rounded-[8px] bg-[#213326] p-4">
                      <p className="text-sm text-[#bfecc8]">Compared with other plan</p>
                      <p className="mt-2 text-white">Total paid difference between paths is {formatCurrency(totalPaidDifference)}.</p>
                    </div>
                  </div>
                )}
              </section>

            </div>

            <div className="space-y-6">
              <PayoffRing
                title="Extra payment impact"
                percent={payoffPercent}
                value={hasLoans ? (monthsSaved > 0 ? formatTenure(monthsSaved) : '0 months') : '-'}
                caption="faster than normal EMIs"
                helperText="Compares your selected plan with normal EMI payments."
                details={payoffProgressDetails}
              />

              <section className="rounded-[8px] border border-[#3b4038] bg-[#20231e] p-5">
                <div className="mb-4 flex items-center gap-3">
                  <CalendarClock className="h-5 w-5 text-[#9ee8b5]" />
                  <h2 className="text-lg font-semibold text-white">Next 3 months</h2>
                </div>
                <div className="space-y-3">
                  {selectedResult.schedule.slice(0, 3).map((row) => (
                    <div key={row.month} className="rounded-[8px] border border-[#353a33] bg-[#171a16] p-3">
                      <div className="mb-2 flex items-center justify-between text-sm text-[#dce6d7]">
                        <span>Month {row.month}</span>
                        <span>{formatCurrency(row.total_payment)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <span className="text-[#9ee8b5]">Principal {formatCurrency(row.principal_paid)}</span>
                        <span className="text-[#efa8a8]">Interest {formatCurrency(row.interest_paid)}</span>
                      </div>
                      {row.events.length > 0 && <p className="mt-2 text-xs text-[#d6b756]">{row.events.join(', ')} paid off</p>}
                    </div>
                  ))}
                  {!hasLoans && <p className="text-sm text-[#aeb4a8]">Add loans to see the next three payment months.</p>}
                </div>
              </section>

              <section className="rounded-[8px] border border-[#3b4038] bg-[#20231e] p-5">
                <h2 className="text-lg font-semibold text-white">Why this plan?</h2>
                <p className="mt-3 text-sm leading-6 text-[#c7c9bd]">
                  {hasStrategyDifference
                    ? `${winner.label} saves ${formatCurrency(strategyInterestSaved)} compared with the other plan and reaches debt-free status ${strategyMonthsSaved} months earlier.`
                    : strategyDifferenceText}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-[8px] bg-[#171a16] p-3">
                    <p className="text-xs text-[#aeb4a8]">Interest saved</p>
                    <p className="mt-1 text-lg font-semibold text-white">{formatCurrency(interestSaved)}</p>
                  </div>
                  <div className="rounded-[8px] bg-[#171a16] p-3">
                    <p className="text-xs text-[#aeb4a8]">Total paid</p>
                    <p className="mt-1 text-lg font-semibold text-white">{formatCurrency(selectedResult.total_paid)}</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
