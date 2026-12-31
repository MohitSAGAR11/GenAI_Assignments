export default function ProfileSelect({ profiles, value, onChange, disabled }) {
  return (
    <label className="field">
      Interview profile
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        <option value="">Select a profile…</option>
        {profiles.map((profile) => (
          <option key={profile._id} value={profile._id}>
            {profile.role} · {profile.experienceLevel} · {profile.topics.join(", ")}
          </option>
        ))}
      </select>
    </label>
  );
}
