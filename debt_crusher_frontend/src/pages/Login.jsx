import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BadgeCheck, CalendarClock, IndianRupee, LockKeyhole, Mail, Phone, Target, UserRound, WalletCards } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const blankLogin = {
  email: '',
  password: '',
};

const blankRegister = {
  name: '',
  mobile: '',
  email: '',
  password: '',
};

export default function Login() {
  const navigate = useNavigate();
  const { loading, login, register, user } = useAuth();
  const [mode, setMode] = useState('login');
  const [loginForm, setLoginForm] = useState(blankLogin);
  const [registerForm, setRegisterForm] = useState(blankRegister);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  const updateLoginForm = (updates) => setLoginForm((current) => ({ ...current, ...updates }));
  const updateRegisterForm = (updates) => setRegisterForm((current) => ({ ...current, ...updates }));

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(loginForm);
      navigate('/', { replace: true });
    } catch (loginError) {
      console.error(loginError);
      setError('Could not log in. Please check your email and password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    if (!registerForm.name.trim() || !registerForm.mobile.trim()) {
      setError('Name and mobile number are required.');
      setSubmitting(false);
      return;
    }

    try {
      await register(registerForm);
      navigate('/', { replace: true });
    } catch (registerError) {
      console.error(registerError);
      setError('Could not create account. Make sure Directus user registration is enabled.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="debt-theme-light min-h-dvh overflow-x-hidden bg-[#10120f] px-3 py-3 text-[#f6f3ea] sm:px-4 sm:py-8">
      <div className="login-shell mx-auto grid w-full min-w-0 max-w-md overflow-hidden rounded-[8px] border border-[#30342e] bg-[#1b1f19] lg:h-[calc(100dvh-4rem)] lg:max-w-5xl lg:grid-cols-[0.9fr_1.1fr]">
        <section className="login-intro order-2 min-w-0 border-t border-[#30342e] bg-[#1c201b] p-4 sm:p-6 lg:order-1 lg:scrollbar-hide lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-t-0">
          <div>
            <div className="mb-5 flex items-center gap-3 sm:mb-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#1f8a5b] text-white">
                <WalletCards className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-white">DebtCrusher</h1>
                <p className="text-sm text-[#aeb4a8]">Simple debt payoff planner</p>
              </div>
            </div>
            <p className="mb-3 inline-flex max-w-full rounded-full border border-[#3c473b] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#9ee8b5]">
              Stop guessing. Start paying with a plan.
            </p>
            <h2 className="text-xl font-semibold leading-tight text-white sm:text-4xl">Know which loan to pay first and how fast you can be debt-free.</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#c7c9bd]">
              DebtCrusher looks at your loans, EMIs, interest rates, and monthly income. Then it gives you a simple plan: what to pay, which loan to focus on, and how much interest you can save.
            </p>
          </div>
          <div className="mt-6 grid gap-3 text-sm text-[#dce6d7] sm:mt-10">
            <div className="min-w-0 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-white">
                <Target className="h-4 w-4 text-[#9ee8b5]" />
                Find your focus loan
              </div>
              See whether you should pay the highest-interest loan first or finish small loans first.
            </div>
            <div className="min-w-0 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-white">
                <IndianRupee className="h-4 w-4 text-[#9ee8b5]" />
                Plan with your income
              </div>
              Add your monthly income and get a realistic extra-payment suggestion.
            </div>
            <div className="min-w-0 rounded-[8px] border border-[#3c473b] bg-[#141713] p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-white">
                <CalendarClock className="h-4 w-4 text-[#9ee8b5]" />
                Know your debt-free month
              </div>
              See your expected debt-free date and the next payments coming up.
            </div>
            <div className="min-w-0 rounded-[8px] border border-[#3c473b] bg-[#213326] p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-[#bfecc8]">
                <BadgeCheck className="h-4 w-4" />
                Why create an account?
              </div>
              Your loans, income plan, and payoff progress stay available when you come back.
            </div>
          </div>
        </section>

        <section className="order-1 min-w-0 p-4 sm:p-8 lg:order-2 lg:min-h-0 lg:overflow-y-auto">
          <div className="mx-auto mb-5 grid max-w-[19rem] min-w-0 grid-cols-2 rounded-[8px] border border-[#3c473b] bg-[#141713] p-1 sm:mb-6 lg:max-w-none">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-[8px] px-4 py-3 text-sm font-semibold transition ${mode === 'login' ? 'bg-[#a9efbf] text-[#102415]' : 'text-[#dce6d7] hover:bg-[#252b24]'}`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-[8px] px-4 py-3 text-sm font-semibold transition ${mode === 'register' ? 'bg-[#a9efbf] text-[#102415]' : 'text-[#dce6d7] hover:bg-[#252b24]'}`}
            >
              Create account
            </button>
          </div>

          {error && <p className="mb-5 rounded-[8px] bg-[#3d1d1d] px-4 py-3 text-sm text-[#ffd6d6]">{error}</p>}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <h2 className="text-2xl font-semibold text-white">Welcome back</h2>
                <p className="mt-1 text-sm text-[#aeb4a8]">Login to continue your debt payoff plan.</p>
              </div>
              <label className="block text-sm text-[#dce6d7]">
                Email
                <span className="mt-2 flex min-w-0 items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                  <Mail className="h-4 w-4 text-[#9ee8b5]" />
                  <input
                    className="min-w-0 w-full bg-transparent text-white outline-none"
                    type="email"
                    value={loginForm.email}
                    onChange={(event) => updateLoginForm({ email: event.target.value })}
                    required
                  />
                </span>
              </label>
              <label className="block text-sm text-[#dce6d7]">
                Password
                <span className="mt-2 flex min-w-0 items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                  <LockKeyhole className="h-4 w-4 text-[#9ee8b5]" />
                  <input
                    className="min-w-0 w-full bg-transparent text-white outline-none"
                    type="password"
                    value={loginForm.password}
                    onChange={(event) => updateLoginForm({ password: event.target.value })}
                    required
                  />
                </span>
              </label>
              <button type="submit" disabled={submitting} className="w-full rounded-[8px] bg-[#178a58] px-4 py-3 text-lg font-semibold text-white hover:bg-[#1a9d65] disabled:cursor-not-allowed disabled:opacity-60">
                {submitting ? 'Logging in...' : 'Login'}
              </button>
              <p className="text-center text-sm text-[#aeb4a8]">
                New to DebtCrusher?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-semibold text-[#9ee8b5] hover:text-[#bdf8ce]"
                >
                  Create your account
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5">
              <div>
                <h2 className="text-2xl font-semibold text-white">Create your account</h2>
                <p className="mt-1 text-sm text-[#aeb4a8]">After creating your account, you will be logged in automatically.</p>
              </div>
              <label className="block text-sm text-[#dce6d7]">
                Full name
                <span className="mt-2 flex min-w-0 items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                  <UserRound className="h-4 w-4 text-[#9ee8b5]" />
                  <input
                    className="min-w-0 w-full bg-transparent text-white outline-none"
                    value={registerForm.name}
                    onChange={(event) => updateRegisterForm({ name: event.target.value })}
                    required
                  />
                </span>
              </label>
              <label className="block text-sm text-[#dce6d7]">
                Mobile number
                <span className="mt-2 flex min-w-0 items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                  <Phone className="h-4 w-4 text-[#9ee8b5]" />
                  <input
                    className="min-w-0 w-full bg-transparent text-white outline-none"
                    type="tel"
                    value={registerForm.mobile}
                    onChange={(event) => updateRegisterForm({ mobile: event.target.value })}
                    required
                  />
                </span>
              </label>
              <label className="block text-sm text-[#dce6d7]">
                Email
                <span className="mt-2 flex min-w-0 items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                  <Mail className="h-4 w-4 text-[#9ee8b5]" />
                  <input
                    className="min-w-0 w-full bg-transparent text-white outline-none"
                    type="email"
                    value={registerForm.email}
                    onChange={(event) => updateRegisterForm({ email: event.target.value })}
                    required
                  />
                </span>
              </label>
              <label className="block text-sm text-[#dce6d7]">
                Password
                <span className="mt-2 flex min-w-0 items-center gap-3 rounded-[8px] bg-[#10120f] px-4 py-3 ring-1 ring-[#454b42] focus-within:ring-[#9ee8b5]">
                  <LockKeyhole className="h-4 w-4 text-[#9ee8b5]" />
                  <input
                    className="min-w-0 w-full bg-transparent text-white outline-none"
                    type="password"
                    minLength={8}
                    value={registerForm.password}
                    onChange={(event) => updateRegisterForm({ password: event.target.value })}
                    required
                  />
                </span>
              </label>
              <button type="submit" disabled={submitting} className="w-full rounded-[8px] bg-[#178a58] px-4 py-3 text-lg font-semibold text-white hover:bg-[#1a9d65] disabled:cursor-not-allowed disabled:opacity-60">
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
