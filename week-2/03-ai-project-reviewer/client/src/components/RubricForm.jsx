import { useState } from "react";
import { apiRequest } from "../api.js";
import { EXAMPLE_RUBRIC } from "../exampleData.js";

const EMPTY_CRITERION = { name: "", description: "" };
const EMPTY_RUBRIC = { title: "", assignmentInstructions: "", criteria: [EMPTY_CRITERION] };

export default function RubricForm({ onCreated }) {
  const [rubric, setRubric] = useState(EMPTY_RUBRIC);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateCriterion = (index, field, value) =>
    setRubric((current) => ({
      ...current,
      criteria: current.criteria.map((criterion, i) => (i === index ? { ...criterion, [field]: value } : criterion)),
    }));

  const addCriterion = () => setRubric((current) => ({ ...current, criteria: [...current.criteria, EMPTY_CRITERION] }));
  const removeCriterion = (index) =>
    setRubric((current) => ({ ...current, criteria: current.criteria.filter((_, i) => i !== index) }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiRequest("/api/rubrics", { method: "POST", body: rubric });
      setRubric(EMPTY_RUBRIC);
      await onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div className="row-between">
        <h2>1. Rubric</h2>
        <button type="button" className="secondary small" onClick={() => setRubric(EXAMPLE_RUBRIC)}>Load example rubric</button>
      </div>
      <form className="stack" onSubmit={handleSubmit}>
        <input placeholder="Rubric title" value={rubric.title} onChange={(e) => setRubric({ ...rubric, title: e.target.value })} required />
        <textarea
          rows={3}
          placeholder="Assignment instructions"
          value={rubric.assignmentInstructions}
          onChange={(e) => setRubric({ ...rubric, assignmentInstructions: e.target.value })}
          required
        />
        {rubric.criteria.map((criterion, index) => (
          <div key={index} className="criterion">
            <input placeholder="Criterion name" value={criterion.name} onChange={(e) => updateCriterion(index, "name", e.target.value)} required />
            <input placeholder="Description" value={criterion.description} onChange={(e) => updateCriterion(index, "description", e.target.value)} required />
            {rubric.criteria.length > 1 && (
              <button type="button" className="secondary small" onClick={() => removeCriterion(index)}>Remove</button>
            )}
          </div>
        ))}
        <div className="row">
          <button type="button" className="secondary" onClick={addCriterion} disabled={rubric.criteria.length >= 10}>Add criterion</button>
          <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save rubric"}</button>
        </div>
      </form>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
