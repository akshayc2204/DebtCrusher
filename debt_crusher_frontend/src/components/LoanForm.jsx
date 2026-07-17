import { useState } from "react";
import { createLoan } from "../lib/debtcrusherApi";

function LoanForm({ reload, userId }) {
  const [form, setForm] = useState({
    name: "",
    balance: "",
    annual_rate: "",
    min_payment: ""
  });

  const submit = async (e) => {
    e.preventDefault();

    await createLoan({
      name: form.name,
      balance: Number(form.balance),
      annual_rate: Number(form.annual_rate),
      monthly_emi: Number(form.min_payment),
      tenure_months: null,
    }, 0, userId);

    setForm({
      name: "",
      balance: "",
      annual_rate: "",
      min_payment: ""
    });

    reload();
  };

  return (
    <form
      onSubmit={submit}
      className="bg-slate-900 p-6 rounded-2xl grid md:grid-cols-4 gap-4 mb-6"
    >
      <input placeholder="Loan Name"
        className="p-3 rounded bg-slate-800"
        value={form.name}
        onChange={(e)=>setForm({...form,name:e.target.value})}
      />

      <input placeholder="Balance"
        className="p-3 rounded bg-slate-800"
        value={form.balance}
        onChange={(e)=>setForm({...form,balance:e.target.value})}
      />

      <input placeholder="Rate %"
        className="p-3 rounded bg-slate-800"
        value={form.annual_rate}
        onChange={(e)=>setForm({...form,annual_rate:e.target.value})}
      />

      <input placeholder="Min Payment"
        className="p-3 rounded bg-slate-800"
        value={form.min_payment}
        onChange={(e)=>setForm({...form,min_payment:e.target.value})}
      />

      <button className="md:col-span-4 bg-green-600 py-3 rounded-xl font-bold">
        Add Loan
      </button>
    </form>
  );
}

export default LoanForm;
