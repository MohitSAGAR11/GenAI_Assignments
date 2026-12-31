import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import ReviewCard from "./ReviewCard.jsx";

export default function ReviewPanel({ submission, onSubmissionChanged, onBusyChange }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(null); // "load" | "generate" | "approve" | null
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading("load");
      setError("");
      try {
        const data = await apiRequest(`/api/submissions/${submission._id}/reviews`);
        if (!ignore) setReviews(data);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(null);
      }
    }
    load();
    return () => {
      ignore = true; // a newer submission was selected: drop this response
    };
  }, [submission._id]);

  useEffect(() => onBusyChange(loading !== null), [loading, onBusyChange]);

  async function handleGenerate() {
    setLoading("generate");
    setError("");
    try {
      const review = await apiRequest(`/api/submissions/${submission._id}/reviews`, { method: "POST" });
      setReviews((current) => [review, ...current]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  // The review was approved elsewhere (e.g. another tab): show the saved version instead of a stale draft.
  async function refreshAfterConflict() {
    try {
      setReviews(await apiRequest(`/api/submissions/${submission._id}/reviews`));
      await onSubmissionChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleApprove(reviewId, finalFeedback) {
    setLoading("approve");
    setError("");
    try {
      const approved = await apiRequest(`/api/reviews/${reviewId}/approve`, { method: "PATCH", body: { finalFeedback } });
      setReviews((current) => current.map((review) => (review._id === approved._id ? approved : review)));
      await onSubmissionChanged();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) await refreshAfterConflict();
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="card wide">
      <div className="row-between">
        <h2>4. Reviews — {submission.projectName}</h2>
        <button onClick={handleGenerate} disabled={loading !== null}>
          {loading === "generate" ? "Generating draft…" : reviews.length ? "Generate another draft" : "Generate AI draft"}
        </button>
      </div>
      <p className="muted">Rubric: {submission.rubricId?.title ?? "unknown"} · Submission status: {submission.status}</p>
      {error && <p className="error">{error}</p>}
      {loading === "load" && <p className="muted">Loading reviews…</p>}
      {loading !== "load" && reviews.length === 0 && <p className="muted">No reviews yet.</p>}
      {reviews.map((review) => (
        <ReviewCard key={review._id} review={review} onApprove={handleApprove} busy={loading !== null} />
      ))}
    </section>
  );
}
