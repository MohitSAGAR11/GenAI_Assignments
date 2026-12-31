export default function SubmissionList({ submissions, selectedId, onSelect, disabled }) {
  return (
    <section className="card">
      <h2>3. Submissions</h2>
      {submissions.length === 0 && <p className="muted">No submissions yet.</p>}
      <ul className="list">
        {submissions.map((submission) => (
          <li key={submission._id}>
            <button
              className={submission._id === selectedId ? "list-item selected" : "list-item"}
              onClick={() => onSelect(submission._id)}
              disabled={disabled}
            >
              <span>{submission.projectName}</span>
              <span className={`status ${submission.status}`}>{submission.status}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
