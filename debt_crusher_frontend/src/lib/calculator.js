import { addMonths } from 'date-fns';

function sortLoansByStrategy(loans, strategy) {
  if (strategy === 'snowball') {
    return loans.sort((a, b) => {
      if (a.balance !== b.balance) return a.balance - b.balance;
      return b.annual_rate - a.annual_rate;
    });
  }

  return loans.sort((a, b) => {
    if (b.annual_rate !== a.annual_rate) return b.annual_rate - a.annual_rate;
    return b.balance - a.balance;
  });
}

export function calculatePayoff(loans, strategy = 'avalanche', extraMonthlyPayment = 0, startDate = new Date()) {
  const currentLoans = loans.map(l => ({
    ...l, 
    id: l.id ?? l.name,
    balance: Number(l.balance) || 0,
    starting_balance: Number(l.balance) || 0,
    annual_rate: Number(l.annual_rate) || 0,
    min_payment: Number(l.min_payment) || 0,
    paid_off: false
  }));
  const baseMonthlyPayment = currentLoans.reduce((sum, loan) => sum + loan.min_payment, 0);
  const loanStats = new Map(
    currentLoans.map((loan) => [
      loan.id,
      {
        loan_id: loan.id,
        loan_name: loan.name,
        interest_paid: 0,
        principal_paid: 0,
        total_paid: 0,
        payoff_month: null,
        payoff_date: null,
        payoff_order_index: null,
      },
    ])
  );
  
  let month = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  
  const schedule = [];
  const payoffOrder = [];
  
  while (currentLoans.some(l => l.balance > 0) && month < 1200) {
    month++;
    
    sortLoansByStrategy(currentLoans, strategy);

    let budgetAvailable = baseMonthlyPayment + (Number(extraMonthlyPayment) || 0);
    let monthInterest = 0;
    let monthPrincipal = 0;
    const newlyPaidOff = [];
    
    for (const loan of currentLoans) {
      if (loan.balance <= 0) continue;

      const monthlyInterestRate = loan.annual_rate / 100 / 12;
      const interestCharge = loan.balance * monthlyInterestRate;
      loan.balance += interestCharge;
      monthInterest += interestCharge;
      loanStats.get(loan.id).interest_paid += interestCharge;

      const payment = Math.min(loan.min_payment, loan.balance, budgetAvailable);
      
      loan.balance -= payment;
      budgetAvailable -= payment;
      const principalPaid = Math.max(0, payment - interestCharge);
      monthPrincipal += principalPaid;
      totalPaid += payment;
      loanStats.get(loan.id).principal_paid += principalPaid;
      loanStats.get(loan.id).total_paid += payment;
    }
    
    totalInterest += monthInterest;

    for (const loan of currentLoans) {
      if (loan.balance > 0 && budgetAvailable > 0) {
        const payment = Math.min(budgetAvailable, loan.balance);
        loan.balance -= payment;
        budgetAvailable -= payment;
        monthPrincipal += payment;
        totalPaid += payment;
        loanStats.get(loan.id).principal_paid += payment;
        loanStats.get(loan.id).total_paid += payment;
      }
    }
    
    for (const loan of currentLoans) {
      if (loan.balance <= 0.01 && !loan.paid_off) {
        loan.balance = 0;
        loan.paid_off = true;
        payoffOrder.push(loan.name);
        newlyPaidOff.push(loan.name);
        const stats = loanStats.get(loan.id);
        stats.payoff_month = month;
        stats.payoff_date = addMonths(startDate, month);
        stats.payoff_order_index = payoffOrder.length;
      }
    }
    
    schedule.push({
      month,
      remaining_balance: currentLoans.reduce((acc, l) => acc + l.balance, 0),
      total_payment: monthPrincipal + monthInterest,
      interest_paid: monthInterest,
      principal_paid: monthPrincipal,
      events: newlyPaidOff
    });
  }
  
  return {
    strategy,
    payoff_months: month,
    payoff_date: addMonths(startDate, month),
    total_interest: totalInterest,
    total_paid: totalPaid,
    schedule,
    payoff_order: payoffOrder,
    loan_breakdowns: Array.from(loanStats.values())
  };
}
