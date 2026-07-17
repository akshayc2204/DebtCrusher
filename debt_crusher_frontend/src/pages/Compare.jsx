import { useEffect, useMemo, useState } from 'react';
import { calculatePayoff } from '../lib/calculator';
import { Loader2, Zap, Snowflake, CheckCircle2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '../lib/utils';
import { listLoans } from '../lib/debtcrusherApi';
import { useAuth } from '../hooks/useAuth';

export default function Compare() {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const { avalanche, snowball } = useMemo(() => {
    if (!loans.length) return { avalanche: null, snowball: null };
    return {
      avalanche: calculatePayoff(loans, 'avalanche', 0),
      snowball: calculatePayoff(loans, 'snowball', 0)
    };
  }, [loans]);

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>;
  if (!loans.length) return <div className="text-center p-12 text-slate-400">Add loans in Dashboard first to compare strategies.</div>;

  const winner = avalanche.total_interest < snowball.total_interest ? 'avalanche' : 'snowball';

  return (
    <div className="space-y-6 px-3 py-4 animate-fade-in-up sm:px-0 sm:py-0 lg:space-y-8">
      <div>
        <h1 className="mb-2 text-3xl font-extrabold text-white sm:text-4xl">Compare Strategies</h1>
        <p className="text-slate-400">See which mathematical approach saves you more money and time.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Avalanche Card */}
        <div className={cn(
          "glass-card p-5 sm:p-8 rounded-3xl relative overflow-hidden transition-all duration-500 hover:scale-[1.01] animate-fade-in-up",
          winner === 'avalanche' ? "border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.15)] animate-glow" : ""
        )} style={{ animationDelay: '0ms' }}>
          {winner === 'avalanche' && (
            <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 animate-pulse-soft" /> Recommended
            </div>
          )}
          <div className="mb-8 flex items-center gap-4 pr-24 sm:pr-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-lg animate-float sm:h-14 sm:w-14">
              <Zap className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Avalanche</h2>
              <p className="text-slate-400 text-sm">Pays highest interest rate first</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <div className="text-sm text-slate-400 mb-1">Time to Debt Free</div>
              <div className="text-3xl font-black tracking-tight text-white sm:text-4xl">{Math.floor(avalanche.payoff_months / 12)}y {avalanche.payoff_months % 12}m</div>
              <div className="text-sm text-slate-500 mt-1">({avalanche.payoff_months} total months)</div>
            </div>
            
            <div className="grid gap-4 border-t border-slate-700/50 pt-6 sm:grid-cols-2">
              <div>
                <div className="text-sm text-slate-400 mb-1">Total Interest</div>
                <div className="text-xl font-bold text-amber-400">${avalanche.total_interest.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
              </div>
              <div>
                <div className="text-sm text-slate-400 mb-1">Total Paid</div>
                <div className="text-xl font-bold text-slate-200">${avalanche.total_paid.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Snowball Card */}
        <div className={cn(
          "glass-card p-5 sm:p-8 rounded-3xl relative overflow-hidden transition-all duration-500 hover:scale-[1.01] animate-fade-in-up",
          winner === 'snowball' ? "border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.15)] animate-glow" : ""
        )} style={{ animationDelay: '100ms' }}>
          {winner === 'snowball' && (
            <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 animate-pulse-soft" /> Recommended
            </div>
          )}
          <div className="mb-8 flex items-center gap-4 pr-24 sm:pr-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-blue-600 text-white shadow-lg animate-float sm:h-14 sm:w-14" style={{ animationDelay: '500ms' }}>
              <Snowflake className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Snowball</h2>
              <p className="text-slate-400 text-sm">Pays lowest balance first</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <div className="text-sm text-slate-400 mb-1">Time to Debt Free</div>
              <div className="text-3xl font-black text-white sm:text-4xl">{Math.floor(snowball.payoff_months / 12)}y {snowball.payoff_months % 12}m</div>
              <div className="text-sm text-slate-500 mt-1">({snowball.payoff_months} total months)</div>
            </div>
            
            <div className="grid gap-4 border-t border-slate-700/50 pt-6 sm:grid-cols-2">
              <div>
                <div className="text-sm text-slate-400 mb-1">Total Interest</div>
                <div className="text-xl font-bold text-blue-400">${snowball.total_interest.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
              </div>
              <div>
                <div className="text-sm text-slate-400 mb-1">Total Paid</div>
                <div className="text-xl font-bold text-slate-200">${snowball.total_paid.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="glass-card mt-8 rounded-3xl p-4 sm:p-6">
        <h3 className="text-xl font-bold text-white mb-6">Payoff Trajectory Comparison</h3>
        <div className="h-[300px] w-full sm:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis 
                dataKey="month" 
                type="number"
                domain={[0, Math.max(avalanche.payoff_months, snowball.payoff_months)]}
                stroke="#64748b" 
                tick={{fill: '#64748b'}}
              />
              <YAxis 
                stroke="#64748b" 
                tick={{fill: '#64748b'}}
                tickFormatter={(value) => `$${(value/1000).toFixed(0)}k`}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
                itemStyle={{ color: '#f8fafc' }}
                labelStyle={{ color: '#94a3b8', marginBottom: '8px' }}
                formatter={(value) => [`$${value.toLocaleString(undefined, {maximumFractionDigits:0})}`, 'Balance']}
                labelFormatter={(label) => `Month ${label}`}
              />
              <Line 
                data={avalanche.schedule} 
                type="monotone" 
                dataKey="remaining_balance" 
                name="Avalanche" 
                stroke="#fbbf24" 
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 8 }}
              />
              <Line 
                data={snowball.schedule} 
                type="monotone" 
                dataKey="remaining_balance" 
                name="Snowball" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
