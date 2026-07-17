import { archiveLoan } from "../lib/debtcrusherApi";

function LoanCard({ loan, reload }) {
  const removeLoan = async () => {
    await archiveLoan(loan.id);
    reload();
  };

  const rateColor =
    loan.annual_rate > 24
      ? "text-red-400"
      : loan.annual_rate > 12
      ? "text-yellow-400"
      : "text-green-400";

  return (
    <div className="bg-slate-900 p-5 rounded-2xl shadow-lg">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-xl font-bold">
          {loan.name}
        </h2>

        <span className={`font-bold ${rateColor}`}>
          {loan.annual_rate}%
        </span>
      </div>

      <p className="text-slate-300 mb-1">
        Balance: ₹{loan.balance}
      </p>

      <p className="text-slate-300 mb-4">
        Min Payment: ₹{loan.min_payment}
      </p>

      <button
        onClick={removeLoan}
        className="bg-red-500 px-4 py-2 rounded-xl font-semibold"
      >
        Delete
      </button>
    </div>
  );
}

export default LoanCard;
