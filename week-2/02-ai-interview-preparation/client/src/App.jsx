import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api.js";
import HistoryPage from "./pages/HistoryPage.jsx";
import PracticePage from "./pages/PracticePage.jsx";
import ProfilesPage from "./pages/ProfilesPage.jsx";
import "./App.css";

const PAGES = [
  { id: "profiles", label: "Profiles" },
  { id: "practice", label: "Practice" },
  { id: "history", label: "Feedback history" },
];

export default function App() {
  const [page, setPage] = useState("profiles");
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadProfiles = useCallback(
    () =>
      apiRequest("/api/profiles")
        .then((data) => {
          setProfiles(data);
          setLoadError("");
        })
        .catch((error) => setLoadError(error.message))
        .finally(() => setLoadingProfiles(false)),
    [],
  );

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Interview Prep Workspace</h1>
        <nav>
          {PAGES.map((item) => (
            <button key={item.id} className={page === item.id ? "tab active" : "tab"} onClick={() => setPage(item.id)}>
              {item.label}
            </button>
          ))}
        </nav>
      </header>
      {loadingProfiles && <p className="muted">Loading profiles…</p>}
      {loadError && <p className="error">{loadError}</p>}
      {page === "profiles" && <ProfilesPage profiles={profiles} loaded={!loadingProfiles && !loadError} onCreated={loadProfiles} />}
      {page === "practice" && <PracticePage profiles={profiles} />}
      {page === "history" && <HistoryPage profiles={profiles} />}
    </div>
  );
}
