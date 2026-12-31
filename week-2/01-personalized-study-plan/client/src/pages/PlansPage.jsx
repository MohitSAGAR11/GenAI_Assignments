import { useCallback, useRef, useState } from "react";
import { apiRequest } from "../api.js";

export default function PlansPage({ goals }) {
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(null); // "preview" | "confirm" | null
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savedPlans, setSavedPlans] = useState([]);
  const latestGoalId = useRef(""); // lets a slow response for a previously selected goal be ignored

  const selectedGoal = goals.find((goal) => goal._id === goalId);

  const loadSavedPlans = useCallback(async (id) => {
    latestGoalId.current = id;
    if (!id) {
      setSavedPlans([]);
      return;
    }
    try {
      const plans = await apiRequest(`/api/plans?goalId=${id}`);
      if (latestGoalId.current === id) setSavedPlans(plans);
    } catch (err) {
      if (latestGoalId.current === id) setError(err.message);
    }
  }, []);

  // Changing the goal throws away the old preview: it belongs to a different goal.
  function handleGoalChange(event) {
    const id = event.target.value;
    setGoalId(id);
    setPreview(null);
    setDraft("");
    setError("");
    setMessage("");
    setSavedPlans([]);
    loadSavedPlans(id);
  }

  async function handlePreview() {
    setLoading("preview");
    setError("");
    setMessage("");
    try {
      const data = await apiRequest("/api/plans/preview", { method: "POST", body: { goalId } });
      setPreview(data);
      setDraft(data.generatedPlan);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  async function handleConfirm() {
    setLoading("confirm");
    setError("");
    try {
      await apiRequest("/api/plans/confirm", {
        method: "POST",
        body: { goalId, goalVersion: preview.goalVersion, previewId: preview.previewId, generatedPlan: draft },
      });
      setMessage("Plan saved.");
      setPreview(null);
      setDraft("");
      await loadSavedPlans(goalId);
    } catch (err) {
      if (err.status === 409) {
        // The goal changed after this preview: the draft is stale, so drop it and ask for a new preview.
        setPreview(null);
        setDraft("");
      }
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  const busy = loading !== null;

  return (
    <main className="layout">
      <section className="card">
        <h2>Generate a plan</h2>
        <label className="form">
          Goal
          <select value={goalId} onChange={handleGoalChange} disabled={busy}>
            <option value="">Select a goal…</option>
            {goals.map((goal) => (
              <option key={goal._id} value={goal._id}>{goal.title}</option>
            ))}
          </select>
        </label>

        {selectedGoal && (
          <p className="muted">
            {selectedGoal.topics.join(", ")} · {selectedGoal.proficiency} · {selectedGoal.hoursPerDay} h/day · due{" "}
            {selectedGoal.deadline.slice(0, 10)}
          </p>
        )}

        <div className="actions">
          <button onClick={handlePreview} disabled={!goalId || busy}>
            {loading === "preview" ? "Generating…" : preview ? "Regenerate" : "Preview plan"}
          </button>
        </div>

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        {preview && (
          <div className="preview">
            <p className="badge">
              Preview only — not saved · {preview.days} day(s) · {preview.availableHours} hour budget
            </p>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={18} />
            <p className="muted">You can edit this draft. Saving stores your approved text; it is not re-checked by the AI.</p>
            <button onClick={handleConfirm} disabled={busy || !draft.trim()}>
              {loading === "confirm" ? "Saving…" : "Save this plan"}
            </button>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Saved plans</h2>
        {!goalId && <p className="muted">Select a goal to see its saved plans.</p>}
        {goalId && savedPlans.length === 0 && <p className="muted">No saved plans for this goal yet.</p>}
        {savedPlans.map((plan) => (
          <article key={plan._id} className="saved-plan">
            <p className="muted">Saved {new Date(plan.createdAt).toLocaleString()} · source: {plan.source}</p>
            <pre>{plan.generatedPlan}</pre>
          </article>
        ))}
      </section>
    </main>
  );
}
