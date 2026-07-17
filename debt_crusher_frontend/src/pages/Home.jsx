import { useEffect, useState } from "react";
import LoanForm from "../components/LoanForm";
import LoanList from "../components/LoanList";
import SummaryBar from "../components/SummaryBar";
import EmptyState from "../components/EmptyState";
import { listLoans } from "../lib/debtcrusherApi";
import { useAuth } from "../hooks/useAuth";

function Home() {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);

  const loadLoans = async () => {
    const userId = user?.id;
    if (!userId) return;

    try {
      const data = await listLoans(userId);
      setLoans(data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    const userId = user?.id;
    if (!userId) return;

    async function loadUserLoans() {
      try {
        const data = await listLoans(userId);
        setLoans(data);
      } catch (error) {
        console.log(error);
      }
    }

    loadUserLoans();
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-5xl font-bold mb-8 text-center">
          DebtCrusher
        </h1>

        <SummaryBar loans={loans} />

        <LoanForm reload={loadLoans} userId={user?.id} />

        {loans.length === 0 ? (
          <EmptyState />
        ) : (
          <LoanList loans={loans} reload={loadLoans} />
        )}
      </div>
    </div>
  );
}

export default Home;
