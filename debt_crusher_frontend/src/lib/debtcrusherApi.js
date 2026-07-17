import { createItem, readItems, updateItem } from '@directus/sdk';
import { directus } from './directus';

const LOAN_FIELDS = [
  'id',
  'name',
  'balance',
  'annual_rate',
  'min_payment',
  'monthly_emi',
  'tenure_months',
  'sort_order',
  'is_active',
  'user',
  'user_created',
  'created_at',
  'updated_at',
];

function dateOnly(value) {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
}

export async function listLoans(userId) {
  if (!userId) return [];

  const filter = {
    is_active: { _neq: false },
    user: { _eq: userId },
  };

  return directus.request(
    readItems('loans', {
      fields: LOAN_FIELDS,
      filter,
      sort: ['sort_order', '-annual_rate', 'name'],
    })
  );
}

export async function createLoan(payload, sortOrder = 0, userId) {
  return directus.request(
    createItem('loans', {
      ...(userId ? { user: userId } : {}),
      name: payload.name,
      balance: Number(payload.balance),
      annual_rate: Number(payload.annual_rate),
      min_payment: Number(payload.monthly_emi),
      monthly_emi: Number(payload.monthly_emi),
      tenure_months: Number(payload.tenure_months) || null,
      sort_order: sortOrder,
      is_active: true,
    })
  );
}

export async function updateLoan(id, payload) {
  return directus.request(
    updateItem('loans', id, {
      name: payload.name,
      balance: Number(payload.balance),
      annual_rate: Number(payload.annual_rate),
      min_payment: Number(payload.monthly_emi),
      monthly_emi: Number(payload.monthly_emi),
      tenure_months: Number(payload.tenure_months) || null,
      is_active: payload.is_active,
    })
  );
}

export async function archiveLoan(id) {
  return directus.request(updateItem('loans', id, { is_active: false }));
}

export async function saveStrategyRun({ result, loans, extraPayment, summaryText }) {
  const strategyRun = await directus.request(
    createItem('strategy_runs', {
      strategy_type: result.strategy,
      total_interest: Number(result.total_interest.toFixed(2)),
      extra_payment: Number(extraPayment) || 0,
      total_paid: Number(result.total_paid.toFixed(2)),
      months_to_payoff: result.payoff_months,
      summary_text: summaryText,
      loan_payoff_order: result.payoff_order.join(' -> '),
      status: 'published',
    })
  );

  await Promise.all([
    saveStrategyMonths(strategyRun.id, result.schedule),
    saveLoanBreakdowns(strategyRun.id, result, loans),
  ]);

  return strategyRun;
}

async function saveStrategyMonths(strategyRunId, schedule) {
  const rows = schedule.map((row) =>
    directus.request(
      createItem('strategy_months', {
        strategy_run: strategyRunId,
        month_number: row.month,
        total_payment: Number(row.total_payment.toFixed(2)),
        principal_paid: Number(row.principal_paid.toFixed(2)),
        interest_paid: Number(row.interest_paid.toFixed(2)),
        remaining_balance: Number(row.remaining_balance.toFixed(2)),
        loans_paid_off: row.events?.join(', ') || null,
        status: 'published',
      })
    )
  );

  await Promise.all(rows);
}

async function saveLoanBreakdowns(strategyRunId, result, loans) {
  const rows = result.loan_breakdowns.map((breakdown) => {
    const loan = loans.find((item) => String(item.id) === String(breakdown.loan_id));
    if (!loan) return null;

    return directus.request(
      createItem('strategy_loan_breakdowns', {
        strategy_run: strategyRunId,
        loan: loan.id,
        payoff_month: breakdown.payoff_month || result.payoff_months,
        payoff_date: dateOnly(breakdown.payoff_date || result.payoff_date),
        interest_paid: Number(breakdown.interest_paid.toFixed(2)),
        principal_paid: Number(breakdown.principal_paid.toFixed(2)),
        total_paid: Number(breakdown.total_paid.toFixed(2)),
        payoff_order_index: breakdown.payoff_order_index || loans.length,
      })
    );
  }).filter(Boolean);

  await Promise.all(rows);
}
