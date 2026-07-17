import { useEffect, useMemo, useState } from 'react';
import { calculatePayoff } from '../lib/calculator';
import { Loader2, Zap } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { listLoans } from '../lib/debtcrusherApi';
import { useAuth } from '../hooks/useAuth';

export default function Simulator() {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extraPayment, setExtraPayment] = useState(0);

  useEffect(() => {
    async function fetchData() {
      if (!user?.id) return;
      try {
        const loansData = await listLoans(user.id);
        setLoans(loansData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user?.id]);

  const { baseline, simulated } = useMemo(() => {
    if (!loans.length) return { baseline: null, simulated: null };
    
    // We'll use Avalanche as default for simulation
    return {
      baseline: calculatePayoff(loans, 'avalanche', 0),
      simulated: calculatePayoff(loans, 'avalanche', Number(extraPayment) || 0)
    };
  }, [loans, extraPayment]);

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>;
  if (!loans.length) return <div className="text-center p-12 text-slate-400">Add loans in Dashboard first to simulate extra payments.</div>;

  const monthsSaved = baseline.payoff_months - simulated.payoff_months;
  const interestSaved = baseline.total_interest - simulated.total_interest;

  return (
    <div className="space-y-6 px-3 py-4 animate-fade-in-up sm:px-0 sm:py-0 lg:space-y-8">
      <div>
        <h1 className="mb-2 text-3xl font-extrabold text-white sm:text-4xl">What If Simulator</h1>
        <p className="text-slate-400">See how much faster you can be debt-free by adding extra money each month.</p>
      </div>

      <div className="glass-card rounded-3xl p-5 animate-fade-in-up sm:p-8" style={{ animationDelay: '100ms' }}>
        <div className="mb-8">
          <label className="mb-4 flex flex-col gap-3 text-sm font-medium text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <span>Extra Monthly Payment</span>
            <span className="w-fit rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-2xl font-bold text-emerald-400">${extraPayment}</span>
          </label>
          <input 
            type="range" 
            min="0" 
            max="5000" 
            step="50"
            value={extraPayment}
            onChange={(e) => setExtraPayment(Number(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 transition-all"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-2">
            <span>$0</span>
            <span>$5,000</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5 transform transition-transform hover:scale-[1.02] sm:p-6">
            <h3 className="text-emerald-400 font-semibold mb-2 flex items-center gap-2"><Zap className="w-5 h-5 animate-pulse-soft" /> Time Saved</h3>
            <div className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              {Math.floor(monthsSaved / 12) > 0 && `${Math.floor(monthsSaved / 12)}y `}
              {monthsSaved % 12}m
            </div>
            <p className="text-sm text-slate-400 mt-2">
              Payoff drops from {baseline.payoff_months} to {simulated.payoff_months} months
            </p>
          </div>
          
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 transform transition-transform hover:scale-[1.02] sm:p-6">
            <h3 className="text-amber-400 font-semibold mb-2">Interest Saved</h3>
            <div className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              ${interestSaved.toLocaleString(undefined, {maximumFractionDigits:0})}
            </div>
            <p className="text-sm text-slate-400 mt-2">
              Total interest drops to ${simulated.total_interest.toLocaleString(undefined, {maximumFractionDigits:0})}
            </p>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-4 sm:p-6">
        <h3 className="text-xl font-bold text-white mb-6">Simulation Trajectory</h3>
        <div className="h-[300px] w-full sm:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <defs>
                <linearGradient id="colorBaseline" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#64748b" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#64748b" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorSimulated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis 
                dataKey="month" 
                type="number"
                domain={[0, baseline.payoff_months]}
                stroke="#64748b" 
              />
              <YAxis 
                stroke="#64748b" 
                tickFormatter={(value) => `$${(value/1000).toFixed(0)}k`}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px' }}
                itemStyle={{ color: '#f8fafc' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Area 
                data={baseline.schedule} 
                type="monotone" 
                dataKey="remaining_balance" 
                name="Baseline ($0 Extra)" 
                stroke="#64748b" 
                fillOpacity={1} 
                fill="url(#colorBaseline)" 
              />
              <Area 
                data={simulated.schedule} 
                type="monotone" 
                dataKey="remaining_balance" 
                name={`Simulated ($${extraPayment} Extra)`} 
                stroke="#10b981" 
                fillOpacity={1} 
                fill="url(#colorSimulated)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card overflow-hidden rounded-3xl p-4 sm:p-6">
        <h3 className="text-xl font-bold text-white mb-6">Monthly Schedule (Simulated)</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="py-3 px-4 text-slate-400 font-medium">Month</th>
                <th className="py-3 px-4 text-slate-400 font-medium text-right">Payment</th>
                <th className="py-3 px-4 text-slate-400 font-medium text-right">Principal</th>
                <th className="py-3 px-4 text-slate-400 font-medium text-right">Interest</th>
                <th className="py-3 px-4 text-slate-400 font-medium text-right">Remaining Balance</th>
              </tr>
            </thead>
            <tbody>
              {simulated.schedule.slice(0, 24).map((row) => (
                <tr key={row.month} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 text-white">Month {row.month}</td>
                  <td className="py-3 px-4 text-right text-slate-300">${row.total_payment.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</td>
                  <td className="py-3 px-4 text-right text-emerald-400">${row.principal_paid.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</td>
                  <td className="py-3 px-4 text-right text-amber-400">${row.interest_paid.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</td>
                  <td className="py-3 px-4 text-right font-bold text-white">${row.remaining_balance.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {simulated.schedule.length > 24 && (
            <div className="text-center py-4 text-slate-500 text-sm italic border-t border-slate-700">
              Showing first 24 months of {simulated.payoff_months} total months.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
