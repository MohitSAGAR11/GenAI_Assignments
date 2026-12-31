import { useState } from "react";
import { apiRequest } from "../api.js";
import ProfileSelect from "../components/ProfileSelect.jsx";

export default function PracticePage({ profiles }) {
  const [profileId, setProfileId] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [practiceSet, setPracticeSet] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubricType, setRubricType] = useState("conceptual");
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(null); // "sets" | "generate" | "review" | null
  const [error, setError] = useState("");

  const busy = loading !== null;

  async function handleProfileChange(id) {
    setProfileId(id);
    setPracticeSet(null);
    setReview(null);
    setError("");
    if (!id) return;
    setLoading("sets");
    try {
      const [latestSet] = await apiRequest(`/api/profiles/${id}/practice-sets`);
      setPracticeSet(latestSet ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  async function handleGenerate() {
    setLoading("generate");
    setError("");
    try {
      setPracticeSet(
        await apiRequest("/api/practice/generate", { method: "POST", body: { profileId, questionCount: Number(questionCount) } }),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  async function handleReview(event) {
    event.preventDefault();
    setLoading("review");
    setError("");
    setReview(null);
    try {
      setReview(await apiRequest("/api/practice/review", { method: "POST", body: { profileId, question, answer, rubricType } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  return (
    <main className="layout">
      <section className="card">
        <h2>1. Generate questions</h2>
        <ProfileSelect profiles={profiles} value={profileId} onChange={handleProfileChange} disabled={busy} />
        <label className="field">
          Number of questions (1–10)
          <input type="number" min="1" max="10" value={questionCount} onChange={(event) => setQuestionCount(event.target.value)} disabled={busy} />
        </label>
        <button onClick={handleGenerate} disabled={!profileId || busy}>
          {loading === "generate" ? "Generating…" : "Generate question set"}
        </button>
        {loading === "sets" && <p className="muted">Loading saved questions…</p>}
        {practiceSet && (
          <div className="result">
            <p className="muted">Saved practice set · {new Date(practiceSet.createdAt).toLocaleString()}</p>
            <pre>{practiceSet.questionsText}</pre>
          </div>
        )}
      </section>

      <section className="card">
        <h2>2. Answer and get feedback</h2>
        <form className="stack" onSubmit={handleReview}>
          <label className="field">
            Question (copy one from the list)
            <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Explain closures" required />
          </label>
          <label className="field">
            Rubric
            <select value={rubricType} onChange={(event) => setRubricType(event.target.value)}>
              <option value="conceptual">Conceptual interview</option>
              <option value="coding">Coding interview</option>
            </select>
          </label>
          <label className="field">
            Your answer
            <textarea rows={8} value={answer} onChange={(event) => setAnswer(event.target.value)} required />
          </label>
          <button type="submit" disabled={!profileId || busy}>
            {loading === "review" ? "Evaluating…" : "Evaluate my answer"}
          </button>
        </form>
        {error && <p className="error">{error}</p>}
        {review && (
          <div className="result">
            <p className="muted">Saved review · {review.rubricType} rubric</p>
            <pre>{review.feedback}</pre>
          </div>
        )}
      </section>
    </main>
  );
}
