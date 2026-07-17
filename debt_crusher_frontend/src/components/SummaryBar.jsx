function SummaryBar({ loans }) {
  const totalDebt = loans.reduce(
    (sum, loan) => sum + Number(loan.balance),
    0
  );

  return (
    <div className="bg-green-700 p-6 rounded-2xl mb-6">
      <h2 className="text-2xl font-bold">
        Total Debt: ₹{totalDebt}
      </h2>

      <p className="text-green-100 mt-1">
        {loans.length} Active Loans
      </p>
    </div>
  );
}

export default SummaryBar;