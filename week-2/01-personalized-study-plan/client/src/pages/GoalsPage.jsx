import { useState } from "react";
import { apiRequest } from "../api.js";

const EMPTY_FORM = { title: "", topics: "", deadline: "", hoursPerDay: "1.5", proficiency: "Beginner" };

const toForm = (goal) => ({
  title: goal.title,
  topics: goal.topics.join(", "),
  deadline: goal.deadline.slice(0, 10),
  hoursPerDay: String(goal.hoursPerDay),
  proficiency: goal.proficiency,
});

const toPayload = (form) => ({
  title: form.title.trim(),
  topics: form.topics.split(",").map((topic) => topic.trim()).filter(Boolean),
  deadline: form.deadline,
  hoursPerDay: Number(form.hoursPerDay),
  proficiency: form.proficiency,
});

export default function GoalsPage({ goals, onGoalsChanged }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const updateField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  function startEdit(goal) {
    setEditingId(goal._id);
    setForm(toForm(goal));
    setError("");
    setMessage("");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (editingId) {
        await apiRequest(`/api/goals/${editingId}`, { method: "PUT", body: toPayload(form) });
        setMessage("Goal updated. Any open preview for this goal is now stale.");
      } else {
        await apiRequest("/api/goals", { method: "POST", body: toPayload(form) });
        setMessage("Goal created.");
      }
      cancelEdit();
      await onGoalsChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="layout">
      <section className="card">
        <h2>{editingId ? "Edit goal" : "New goal"}</h2>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Title
            <input value={form.title} onChange={updateField("title")} required />
          </label>
          <label>
            Topics (comma separated)
            <input value={form.topics} onChange={updateField("topics")} placeholder="Hooks, Routing, Redux" required />
          </label>
          <label>
            Deadline
            <input type="date" value={form.deadline} onChange={updateField("deadline")} required />
          </label>
          <label>
            Hours per day
            <input type="number" min="0.5" max="12" step="0.5" value={form.hoursPerDay} onChange={updateField("hoursPerDay")} required />
          </label>
          <label>
            Proficiency
            <select value={form.proficiency} onChange={updateField("proficiency")}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <div className="actions">
            <button type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Update goal" : "Create goal"}</button>
            {editingId && <button type="button" className="secondary" onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
      </section>

      <section className="card">
        <h2>Saved goals</h2>
        {goals.length === 0 && <p className="muted">No goals yet. Run <code>npm run seed</code> or create one.</p>}
        <ul className="list">
          {goals.map((goal) => (
            <li key={goal._id}>
              <strong>{goal.title}</strong>
              <span className="muted">
                {goal.topics.join(", ")} · {goal.proficiency} · {goal.hoursPerDay} h/day · due {goal.deadline.slice(0, 10)}
              </span>
              <button className="secondary small" onClick={() => startEdit(goal)}>Edit</button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
