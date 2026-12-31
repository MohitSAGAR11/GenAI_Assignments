import { useState } from "react";
import { apiRequest } from "../api.js";
import ProfileSelect from "../components/ProfileSelect.jsx";

export default function HistoryPage({ profiles }) {
  const [profileId, setProfileId] = useState("");
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleProfileChange(id) {
    setProfileId(id);
    setReviews([]);
    setError("");
    if (!id) return;
    setLoading(true);
    try {
      setReviews(await apiRequest(`/api/profiles/${id}/reviews`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="single">
      <section className="card">
        <h2>Feedback history</h2>
        <ProfileSelect profiles={profiles} value={profileId} onChange={handleProfileChange} disabled={loading} />
        {loading && <p className="muted">Loading…</p>}
        {error && <p className="error">{error}</p>}
        {profileId && !loading && !error && reviews.length === 0 && <p className="muted">No reviews saved for this profile.</p>}
        {reviews.map((review) => (
          <article key={review._id} className="review">
            <p className="muted">{new Date(review.createdAt).toLocaleString()} · {review.rubricType} rubric</p>
            <p><strong>Q:</strong> {review.question}</p>
            <p><strong>Your answer:</strong> {review.answer}</p>
            <pre>{review.feedback}</pre>
          </article>
        ))}
      </section>
    </main>
  );
}
