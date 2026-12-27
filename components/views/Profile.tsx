"use client";

import { useState } from "react";
import { Icon, type IconName } from "../Icons";
import { FormField } from "../ui";
import { applyMotion, MOTION_KEY } from "../MotionPreference";

type Props = {
  userName: string;
  userEmail: string;
  profileName: string;
  setProfileName: (value: string) => void;
  dateFormat: string;
  setDateFormat: (value: string) => void;
  savingProfile: boolean;
  onSaveProfile: (e: React.FormEvent<HTMLFormElement>) => void;
  newPassword: string;
  setNewPassword: (value: string) => void;
  confirmPassword: string;
  setConfirmPassword: (value: string) => void;
  savingPassword: boolean;
  onChangePassword: (e: React.FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
};

const tabs: [string, IconName][] = [["Profile", "profile"], ["Security", "shield"], ["Preferences", "clock"], ["Session", "signout"]];

export default function Profile(props: Props) {
  const [tab, setTab] = useState("Profile");
  const [reduced, setReduced] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.motion === "reduced");

  const toggleMotion = (value: boolean) => {
    setReduced(value);
    applyMotion(value);
    try {
      localStorage.setItem(MOTION_KEY, value ? "reduced" : "full");
    } catch {
      // The choice still applies for this visit.
    }
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[280px_1fr]">
      <aside className="glass p-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--ice)]/15 text-2xl font-semibold text-[var(--ice-soft)]">{props.userName.charAt(0).toUpperCase()}</div>
        <p className="mt-3 break-words text-lg font-semibold">{props.userName}</p>
        <p className="meta break-all">{props.userEmail}</p>
        <div className="mt-5 grid grid-cols-2 gap-1 lg:grid-cols-1" role="group" aria-label="Account sections">
          {tabs.map(([name, icon]) => (
            <button type="button" key={name} className="nav-item" aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}><Icon name={icon} />{name}</button>
          ))}
        </div>
      </aside>

      <section key={tab} className="glass enter max-w-2xl p-5 md:p-7">
        {tab === "Profile" && (
          <form onSubmit={props.onSaveProfile} className="space-y-4">
            <div><h2 className="panel-title">Your account details</h2><p className="panel-sub">The name and date format saved with your account.</p></div>
            <FormField label="Display name"><input value={props.profileName} onChange={(e) => props.setProfileName(e.target.value)} maxLength={80} required className="field" /></FormField>
            <FormField label="Email address"><input value={props.userEmail} readOnly disabled className="field" /></FormField>
            <FormField label="Date format">
              <select value={props.dateFormat} onChange={(e) => props.setDateFormat(e.target.value)} className="field"><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select>
            </FormField>
            <button type="submit" disabled={props.savingProfile} className="btn btn-primary">{props.savingProfile ? "Saving..." : "Save profile"}</button>
          </form>
        )}
        {tab === "Security" && (
          <form onSubmit={props.onChangePassword} className="space-y-4">
            <div><h2 className="panel-title">Change password</h2><p className="panel-sub">Use at least 8 characters. Your password is handled by Supabase Auth.</p></div>
            <FormField label="New password"><input type="password" value={props.newPassword} onChange={(e) => props.setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" required className="field" /></FormField>
            <FormField label="Confirm new password"><input type="password" value={props.confirmPassword} onChange={(e) => props.setConfirmPassword(e.target.value)} minLength={8} autoComplete="new-password" required className="field" /></FormField>
            <button type="submit" disabled={props.savingPassword} className="btn btn-primary">{props.savingPassword ? "Updating..." : "Update password"}</button>
          </form>
        )}
        {tab === "Preferences" && (
          <div>
            <h2 className="panel-title">Motion</h2>
            <p className="panel-sub">Your system setting is always respected. This also stops animation on this device.</p>
            <label className="mt-4 flex items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-[var(--ice)]" checked={reduced} onChange={(e) => toggleMotion(e.target.checked)} />
              Reduce motion
            </label>
          </div>
        )}
        {tab === "Session" && (
          <div>
            <h2 className="panel-title">Account session</h2>
            <p className="panel-sub">Your complaint records and evidence are tied to your signed-in account and protected by Supabase access policies.</p>
            <button type="button" onClick={props.onSignOut} className="btn btn-danger mt-4">Sign out of CivicTrack</button>
          </div>
        )}
      </section>
    </div>
  );
}
