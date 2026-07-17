import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  CalendarClock,
  IndianRupee,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Target,
  TrendingDown,
  UserRound,
  WalletCards,
} from 'lucide-react';
import { getAssetUrl } from '../lib/authApi';
import { listLoans } from '../lib/debtcrusherApi';
import { getEmiIncomeHealth } from '../lib/utils';
import { useAuth } from '../hooks/useAuth';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

function getFullName(user) {
  return [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'DebtCrusher user';
}

function getMobile(user) {
  const description = user?.description || '';
  const match = description.match(/Mobile:\s*(.+)/i);
  return match?.[1] || '';
}

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateIncome, updateProfile, uploadAvatar } = useAuth();
  const initialName = useMemo(() => getFullName(user), [user]);
  const initialMobile = useMemo(() => getMobile(user), [user]);
  const avatarUrl = getAssetUrl(user?.avatar);
  const [form, setForm] = useState({
    name: initialName,
    mobile: initialMobile,
  });
  const [loans, setLoans] = useState([]);
  const [saving, setSaving] = useState(false);
  const [savingIncome, setSavingIncome] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [incomeDraft, setIncomeDraft] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('debtcrusher_theme') || 'default');

  useEffect(() => {
    let isMounted = true;

    async function loadLoans() {
      if (!user?.id) return;
      try {
        const activeLoans = await listLoans(user.id);
        if (isMounted) setLoans(activeLoans);
      } catch (loanError) {
        console.error(loanError);
      }
    }

    loadLoans();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    setForm({
      name: initialName,
      mobile: initialMobile,
    });
  }, [initialName, initialMobile]);

  useEffect(() => {
    setIncomeDraft(user?.monthly_income ? String(user.monthly_income) : '');
  }, [user?.monthly_income]);

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === 'debtcrusher_theme') {
        setTheme(event.newValue || 'default');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const totalDebt = loans.reduce((sum, loan) => sum + Number(loan.balance || 0), 0);
  const monthlyEmi = loans.reduce((sum, loan) => sum + Number(loan.monthly_emi || loan.min_payment || 0), 0);
  const monthlyIncome = Number(user?.monthly_income) || 0;
  const afterEmi = Math.max(0, monthlyIncome - monthlyEmi);
  const emiIncomeHealth = getEmiIncomeHealth(monthlyEmi, monthlyIncome);
  const emiPercent = emiIncomeHealth.percent;
  const highestRateLoan = [...loans].sort((a, b) => Number(b.annual_rate || 0) - Number(a.annual_rate || 0))[0];
  const profileScore = [user?.avatar, form.name, form.mobile, user?.email, monthlyIncome].filter(Boolean).length;
  const profilePercent = Math.round((profileScore / 5) * 100);
  const budgetStatus = emiIncomeHealth.message;
  const nextStep = !loans.length
    ? 'Add your first loan to unlock your payoff plan.'
    : !monthlyIncome
      ? 'Add monthly income to get a budget-aware extra payment suggestion.'
      : highestRateLoan
        ? `Review ${highestRateLoan.name} first because it has the highest interest rate.`
        : 'Your account is ready for planning.';

  const updateForm = (updates) => {
    setForm((current) => ({ ...current, ...updates }));
    setMessage('');
    setError('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      await updateProfile(form);
      setMessage('Profile updated successfully.');
    } catch (saveError) {
      console.error(saveError);
      setError('Could not update your profile right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIncome = async (event) => {
    event.preventDefault();
    setSavingIncome(true);
    setMessage('');
    setError('');

    try {
      await updateIncome(Number(incomeDraft) || 0);
      setMessage('Monthly income saved successfully.');
    } catch (incomeError) {
      console.error(incomeError);
      setError('Could not save monthly income right now.');
    } finally {
      setSavingIncome(false);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }

    setUploading(true);
    setMessage('');
    setError('');

    try {
      await uploadAvatar(file);
      setMessage('Profile image updated.');
    } catch (uploadError) {
      console.error(uploadError);
      setError('Could not upload your profile image. Check Directus file permissions.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <main className={`debt-theme-${theme} min-h-dvh bg-[#10120f] px-3 py-4 text-[#f6f3ea] sm:px-5 sm:py-6`}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col-reverse items-stretch justify-between gap-4 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 rounded-[8px] border border-[#41493f] bg-[#171a16] px-4 py-2 text-sm font-semibold text-[#dce6d7] hover:bg-[#252b24] sm:justify-start"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#1f8a5b] text-white">
              <WalletCards className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-white">DebtCrusher Profile</h1>
              <p className="text-sm text-[#aeb4a8]">Your account, budget, and payoff snapshot</p>
            </div>
          </div>
        </header>

        <section className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-4 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-center">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative shrink-0 self-center sm:self-auto">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#a9efbf] text-[#102415] ring-4 ring-[#213326]">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <UserRound className="h-11 w-11" />
                  )}
                </div>
                <label className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#41493f] bg-[#171a16] text-[#dce6d7] hover:bg-[#252b24]" title="Upload profile image">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} disabled={uploading} />
                </label>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#9ee8b5]">{uploading ? 'Uploading image...' : `Hi, ${getFullName(user)}`}</p>
                <h2 className="mt-2 max-w-4xl text-xl font-semibold leading-tight text-white sm:text-4xl">
                  {nextStep}
                </h2>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-[#c7c9bd]">
                  {budgetStatus}
                </p>
              </div>
            </div>
            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex items-center justify-center gap-2 rounded-[8px] bg-[#a9efbf] px-4 py-3 text-sm font-semibold text-[#102415] hover:bg-[#bdf8ce]"
              >
                Manage Loan
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {(message || error) && (
          <section className="space-y-3">
            {message && <p className="rounded-[8px] bg-[#213326] px-4 py-3 text-sm text-[#bfecc8]">{message}</p>}
            {error && <p className="rounded-[8px] bg-[#3d1d1d] px-4 py-3 text-sm text-[#ffd6d6]">{error}</p>}
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0 rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5">
            <IndianRupee className="h-5 w-5 text-[#9ee8b5]" />
            <p className="mt-4 text-sm text-[#aeb4a8]">Total debt</p>
            <p className="mt-1 break-words text-xl font-semibold leading-tight text-white xl:text-2xl">{formatCurrency(totalDebt)}</p>
          </div>
          <div className="min-w-0 rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5">
            <WalletCards className="h-5 w-5 text-[#9ee8b5]" />
            <p className="mt-4 text-sm text-[#aeb4a8]">Active loans</p>
            <p className="mt-1 break-words text-xl font-semibold leading-tight text-white xl:text-2xl">{loans.length}</p>
          </div>
          <div className="min-w-0 rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5">
            <TrendingDown className="h-5 w-5 text-[#9ee8b5]" />
            <p className="mt-4 text-sm text-[#aeb4a8]">Monthly EMI</p>
            <p className="mt-1 break-words text-xl font-semibold leading-tight text-white xl:text-2xl">{formatCurrency(monthlyEmi)}</p>
          </div>
          <div className="min-w-0 rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5">
            <IndianRupee className="h-5 w-5 text-[#9ee8b5]" />
            <p className="mt-4 text-sm text-[#aeb4a8]">Monthly income</p>
            <p className="mt-1 break-words text-xl font-semibold leading-tight text-white xl:text-2xl">{monthlyIncome ? formatCurrency(monthlyIncome) : '-'}</p>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
          <aside className="space-y-6">
            <section className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#213326] text-[#9ee8b5]">
                  <UserRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">Personal details</h2>
                  <p className="text-sm text-[#aeb4a8]">Used to personalize your dashboard</p>
                </div>
              </div>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex items-center gap-3 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4 text-[#dce6d7]">
                  <UserRound className="h-4 w-4 text-[#9ee8b5]" />
                  <span className="min-w-0 truncate">{getFullName(user)}</span>
                </div>
                <div className="flex items-center gap-3 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4 text-[#dce6d7]">
                  <Mail className="h-4 w-4 text-[#9ee8b5]" />
                  <span className="min-w-0 truncate">{user?.email || '-'}</span>
                </div>
                <div className="flex items-center gap-3 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4 text-[#dce6d7]">
                  <Phone className="h-4 w-4 text-[#9ee8b5]" />
                  <span>{initialMobile || 'Mobile number not added'}</span>
                </div>
                <div className="flex items-center gap-3 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4 text-[#dce6d7]">
                  <ShieldCheck className="h-4 w-4 text-[#9ee8b5]" />
                  <span className="capitalize">{user?.status || 'active'} account</span>
                </div>
              </div>
            </section>

            <section className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BadgeCheck className="h-5 w-5 text-[#9ee8b5]" />
                  <h2 className="text-xl font-semibold text-white">Profile strength</h2>
                </div>
                <span className="rounded-full border border-[#3c473b] px-3 py-1 text-sm font-semibold text-[#9ee8b5]">{profilePercent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#0f110f]">
                <div className="h-full rounded-full bg-[#a9efbf]" style={{ width: `${profilePercent}%` }} />
              </div>
              <p className="mt-3 text-sm leading-6 text-[#c7c9bd]">
                {profileScore === 5 ? 'Your profile has the key account and planning details added.' : 'Add your photo, mobile number, and monthly income so your plan feels complete.'}
              </p>
            </section>

            <section className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <Target className="h-5 w-5 text-[#9ee8b5]" />
                <h2 className="text-xl font-semibold text-white">Next best action</h2>
              </div>
              <p className="text-sm leading-6 text-[#c7c9bd]">{nextStep}</p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#41493f] bg-[#171a16] px-4 py-3 text-sm font-semibold text-[#dce6d7] hover:bg-[#252b24]"
              >
                Continue planning
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          </aside>

          <section className="space-y-6">
            <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
              <form onSubmit={handleSaveIncome} className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#213326] text-[#9ee8b5]">
                    <IndianRupee className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Monthly income</h2>
                    <p className="text-sm text-[#aeb4a8]">Helps calculate a realistic extra payment</p>
                  </div>
                </div>
                <label className="block text-sm text-[#dce6d7]">
                  Take-home income
                  <span className="mt-2 flex items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                    <IndianRupee className="h-4 w-4 text-[#9ee8b5]" />
                    <input
                      className="w-full bg-transparent text-white outline-none"
                      type="number"
                      min="0"
                      value={incomeDraft}
                      onChange={(event) => {
                        setIncomeDraft(event.target.value);
                        setMessage('');
                        setError('');
                      }}
                      placeholder="Example: 75000"
                    />
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={savingIncome}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#178a58] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1a9d65] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingIncome ? 'Saving income...' : 'Save income'}
                </button>
              </form>

              <section className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#213326] text-[#9ee8b5]">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Budget snapshot</h2>
                    <p className="text-sm text-[#aeb4a8]">How your EMIs compare with income</p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                    <p className="text-xs text-[#aeb4a8]">EMI load</p>
                    <p className="mt-1 text-2xl font-semibold text-white">{monthlyIncome ? `${emiPercent}%` : '-'}</p>
                    <p className="mt-1 text-xs text-[#aeb4a8]">{monthlyIncome ? emiIncomeHealth.label : 'of income'}</p>
                  </div>
                  <div className="rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
                    <p className="text-xs text-[#aeb4a8]">After EMI</p>
                    <p className="mt-1 text-2xl font-semibold text-white">{monthlyIncome ? formatCurrency(afterEmi) : '-'}</p>
                  </div>
                </div>
                <p className="mt-4 rounded-[8px] border border-[#3c473b] bg-[#141713] px-4 py-3 text-sm leading-6 text-[#c7c9bd]">
                  {budgetStatus}
                </p>
              </section>
            </section>

            <section className="rounded-[8px] border border-[#30342e] bg-[#1b1f19] p-5 sm:p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold text-white">Edit profile</h2>
                <p className="mt-1 text-sm text-[#aeb4a8]">Keep your name, mobile number, and account identity updated.</p>
              </div>

              <form onSubmit={handleSave} className="space-y-5">
                <label className="block text-sm text-[#dce6d7]">
                  Full name
                  <span className="mt-2 flex items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                    <UserRound className="h-4 w-4 text-[#9ee8b5]" />
                    <input
                      className="w-full bg-transparent text-white outline-none"
                      value={form.name}
                      onChange={(event) => updateForm({ name: event.target.value })}
                      required
                    />
                  </span>
                </label>
                <label className="block text-sm text-[#dce6d7]">
                  Mobile number
                  <span className="mt-2 flex items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                    <Phone className="h-4 w-4 text-[#9ee8b5]" />
                    <input
                      className="w-full bg-transparent text-white outline-none"
                      type="tel"
                      value={form.mobile}
                      onChange={(event) => updateForm({ mobile: event.target.value })}
                    />
                  </span>
                </label>
                <label className="block text-sm text-[#aeb4a8]">
                  Email
                  <span className="mt-2 flex items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 opacity-75 ring-1 ring-[#454b42]">
                    <Mail className="h-4 w-4 text-[#9ee8b5]" />
                    <input className="w-full bg-transparent text-white outline-none" value={user?.email || ''} disabled />
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#178a58] px-4 py-3 text-lg font-semibold text-white hover:bg-[#1a9d65] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-5 w-5" />
                  {saving ? 'Saving...' : 'Save profile'}
                </button>
              </form>
            </section>

          </section>
        </section>
      </div>
    </main>
  );
}
