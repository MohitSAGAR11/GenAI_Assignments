import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api.js";
import ReviewPanel from "./components/ReviewPanel.jsx";
import RubricForm from "./components/RubricForm.jsx";
import SubmissionForm from "./components/SubmissionForm.jsx";
import SubmissionList from "./components/SubmissionList.jsx";
import "./App.css";

export default function App() {
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [error, setError] = useState("");

  const loadRubrics = useCallback(async () => {
    try {
      setRubrics(await apiRequest("/api/rubrics"));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadSubmissions = useCallback(async () => {
    try {
      setSubmissions(await apiRequest("/api/submissions"));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadRubrics();
    loadSubmissions();
  }, [loadRubrics, loadSubmissions]);

  const selectedSubmission = submissions.find((submission) => submission._id === selectedId);

  return (
    <div className="app">
      <header>
        <h1>Project Review Dashboard</h1>
        <p className="muted">AI drafts are suggestions. Nothing is released until an instructor approves it.</p>
      </header>
      {error && <p className="error">{error}</p>}
      <div className="grid">
        <RubricForm onCreated={loadRubrics} />
        <SubmissionForm rubrics={rubrics} onCreated={loadSubmissions} />
        <SubmissionList submissions={submissions} selectedId={selectedId} onSelect={setSelectedId} disabled={reviewBusy} />
        {selectedSubmission ? (
          <ReviewPanel
            key={selectedSubmission._id}
            submission={selectedSubmission}
            onSubmissionChanged={loadSubmissions}
            onBusyChange={setReviewBusy}
          />
        ) : (
          <section className="card wide"><p className="muted">Select a submission to review it.</p></section>
        )}
      </div>
    </div>
  );
}
