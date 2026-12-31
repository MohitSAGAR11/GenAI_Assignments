import { useState } from "react";
import { apiRequest } from "../api.js";

const EMPTY_FORM = { role: "", experienceLevel: "Beginner", topics: "" };

export default function ProfilesPage({ profiles, loaded, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiRequest("/api/profiles", {
        method: "POST",
        body: {
          role: form.role,
          experienceLevel: form.experienceLevel,
          topics: form.topics.split(",").map((topic) => topic.trim()).filter(Boolean),
        },
      });
      setForm(EMPTY_FORM);
      await onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="layout">
      <section className="card">
        <h2>Create profile</h2>
        <form className="stack" onSubmit={handleSubmit}>
          <label className="field">
            Role
            <input value={form.role} onChange={updateField("role")} placeholder="Frontend Developer" required />
          </label>
          <label className="field">
            Experience level
            <select value={form.experienceLevel} onChange={updateField("experienceLevel")}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <label className="field">
            Topics (comma separated)
            <input value={form.topics} onChange={updateField("topics")} placeholder="JavaScript, React, Browser APIs" required />
          </label>
          <button type="submit" disabled={saving}>{saving ? "Saving…" : "Create profile"}</button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Saved profiles</h2>
        {loaded && profiles.length === 0 && <p className="muted">No profiles yet.</p>}
        <ul className="list">
          {profiles.map((profile) => (
            <li key={profile._id}>
              <strong>{profile.role}</strong>
              <span className="muted">{profile.experienceLevel} · {profile.topics.join(", ")}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
