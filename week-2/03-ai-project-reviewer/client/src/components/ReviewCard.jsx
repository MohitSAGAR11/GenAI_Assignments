import { useState } from "react";

export default function ReviewCard({ review, onApprove, busy }) {
  const [finalText, setFinalText] = useState(review.draftFeedback);

  function handleApprove() {
    const confirmed = window.confirm("Approve and release this feedback? This cannot be undone.");
    if (confirmed) onApprove(review._id, finalText);
  }

  return (
    <article className={`review ${review.status}`}>
      <p className="muted">
        <span className={`status ${review.status}`}>{review.status}</span> · created {new Date(review.createdAt).toLocaleString()}
        {review.approvedAt && ` · approved ${new Date(review.approvedAt).toLocaleString()}`}
      </p>

      <h4>AI draft (not released)</h4>
      <pre>{review.draftFeedback}</pre>

      {review.status === "approved" ? (
        <>
          <h4>Instructor-approved feedback</h4>
          <pre className="final">{review.finalFeedback}</pre>
        </>
      ) : (
        <>
          <h4>Edit before approval</h4>
          <textarea rows={10} value={finalText} onChange={(event) => setFinalText(event.target.value)} />
          <button onClick={handleApprove} disabled={busy || !finalText.trim()}>Approve feedback</button>
        </>
      )}
    </article>
  );
}
