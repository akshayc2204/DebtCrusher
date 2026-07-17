function EmptyState() {
  return (
    <div className="bg-slate-900 rounded-2xl p-10 text-center">
      <h2 className="text-2xl font-bold mb-3">
        No Loans Added
      </h2>

      <p className="text-slate-400">
        Add your first loan to begin your debt payoff strategy.
      </p>
    </div>
  );
}

export default EmptyState;