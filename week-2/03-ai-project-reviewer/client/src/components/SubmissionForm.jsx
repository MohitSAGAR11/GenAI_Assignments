import { useState } from "react";
import { apiRequest } from "../api.js";

const EMPTY = { rubricId: "", projectName: "", summary: "", codeExcerpt: "" };

export default function SubmissionForm({ rubrics, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiRequest("/api/submissions", { method: "POST", body: form });
      setForm({ ...EMPTY, rubricId: form.rubricId });
      await onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>2. Submission (synthetic)</h2>
      <form className="stack" onSubmit={handleSubmit}>
        <select value={form.rubricId} onChange={update("rubricId")} required>
          <option value="">Select rubric…</option>
          {rubrics.map((rubric) => (
            <option key={rubric._id} value={rubric._id}>{rubric.title}</option>
          ))}
        </select>
        <input placeholder="Project name" value={form.projectName} onChange={update("projectName")} required />
        <textarea rows={3} placeholder="Submission summary" value={form.summary} onChange={update("summary")} required />
        <textarea rows={6} className="code" placeholder="Code excerpt (optional)" value={form.codeExcerpt} onChange={update("codeExcerpt")} />
        <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save submission"}</button>
      </form>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
