import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api.js";
import GoalsPage from "./pages/GoalsPage.jsx";
import PlansPage from "./pages/PlansPage.jsx";
import "./App.css";

export default function App() {
  const [page, setPage] = useState("plans");
  const [goals, setGoals] = useState([]);
  const [goalsError, setGoalsError] = useState("");

  const loadGoals = useCallback(async () => {
    try {
      setGoals(await apiRequest("/api/goals"));
      setGoalsError("");
    } catch (error) {
      setGoalsError(error.message);
    }
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>StudyPlan Generator</h1>
        <nav>
          <button className={page === "plans" ? "tab active" : "tab"} onClick={() => setPage("plans")}>
            Plans
          </button>
          <button className={page === "goals" ? "tab active" : "tab"} onClick={() => setPage("goals")}>
            Goals
          </button>
        </nav>
      </header>

      {goalsError && <p className="error">{goalsError}</p>}

      {page === "goals" ? (
        <GoalsPage goals={goals} onGoalsChanged={loadGoals} />
      ) : (
        <PlansPage goals={goals} />
      )}
    </div>
  );
}
