import LoanCard from "./LoanCard";

function LoanList({ loans, reload }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {loans.map((loan) => (
        <LoanCard
          key={loan.id}
          loan={loan}
          reload={reload}
        />
      ))}
    </div>
  );
}

export default LoanList;