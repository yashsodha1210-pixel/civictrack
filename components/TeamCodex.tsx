"use client";

import { useState } from "react";
import { Icon } from "./Icons";

export default function TeamCodex() {
  const [open, setOpen] = useState(false);

  return (
    <div onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      {open && (
        <section id="team-codex" className="glass team-panel" aria-label="Team CODEX information">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Team CODEX</h2>
              <p className="meta">CivicTrack · Winter Hackathon ’26</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-sm btn-icon" aria-label="Close Team CODEX panel"><Icon name="close" size={14} /></button>
          </div>
          <p className="meta mt-3">Building a citizen-first workspace to organize complaints, evidence and follow-ups, from complaint to closure.</p>
        </section>
      )}
      <button type="button" className="glass team-trigger" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="team-codex" aria-label="Team CODEX">
        <Icon name="team" size={17} />
        <span>Team CODEX</span>
      </button>
    </div>
  );
}
