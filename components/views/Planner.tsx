"use client";

import { useState } from "react";
import { Icon } from "../Icons";
import { EmptyState, FormField, Skeleton } from "../ui";
import { formatDate } from "../format";
import type { Complaint, FollowUpItem } from "../types";

type Props = {
  complaints: Complaint[];
  followUps: FollowUpItem[];
  ready: boolean;
  filter: string;
  setFilter: (value: string) => void;
  editingId: string | null;
  complaintId: string;
  setComplaintId: (value: string) => void;
  dueDate: string;
  setDueDate: (value: string) => void;
  note: string;
  setNote: (value: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onEdit: (item: FollowUpItem) => void;
  onCancelEdit: () => void;
  onToggle: (item: FollowUpItem) => void;
  onDelete: (item: FollowUpItem) => void;
  onRefresh: () => void;
};

export default function Planner(props: Props) {
  const { complaints, followUps, ready, filter, setFilter, editingId, saving } = props;
  const today = new Date().toISOString().slice(0, 10);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [day, setDay] = useState("");

  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const blanks = (first.getUTCDay() + 6) % 7;
  const shift = (step: number) => setMonth(new Date(Date.UTC(year, monthNumber - 1 + step, 1)).toISOString().slice(0, 7));

  const isOverdue = (item: FollowUpItem) => !item.is_completed && item.due_date < today;
  const visible = followUps.filter((item) => {
    if (day) return item.due_date === day;
    if (filter === "Active") return !item.is_completed;
    if (filter === "Overdue") return isOverdue(item);
    if (filter === "Completed") return item.is_completed;
    return true;
  });

  const summary = [
    { label: "Active", value: followUps.filter((i) => !i.is_completed).length, tone: "tone-submitted" },
    { label: "Overdue", value: followUps.filter(isOverdue).length, tone: "tone-danger" },
    { label: "Completed", value: followUps.filter((i) => i.is_completed).length, tone: "tone-resolved" },
  ];

  const pickDay = (value: string) => {
    const next = day === value ? "" : value;
    setDay(next);
    if (next && next >= today && !editingId) props.setDueDate(next);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {summary.map((s) => (
          <div key={s.label} className={`glass p-4 ${s.tone}`}>
            <p className="meta">{s.label}</p>
            <p className="text-3xl font-semibold tabular-nums text-[var(--tone)]">{s.value.toString().padStart(2, "0")}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="glass p-4 md:p-5" aria-label="Follow-up calendar">
          <div className="flex items-center justify-between">
            <button type="button" className="btn btn-sm btn-icon" onClick={() => shift(-1)} aria-label="Previous month"><Icon name="chevronLeft" /></button>
            <h2 className="panel-title" aria-live="polite">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
            <button type="button" className="btn btn-sm btn-icon" onClick={() => shift(1)} aria-label="Next month"><Icon name="chevronRight" /></button>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name) => <span key={name} className="fine">{name}</span>)}
            {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
            {Array.from({ length }, (_, i) => {
              const value = `${month}-${String(i + 1).padStart(2, "0")}`;
              const due = followUps.filter((item) => item.due_date === value);
              const tone = due.some(isOverdue) ? "tone-danger" : due.some((item) => !item.is_completed) ? "tone-submitted" : "tone-resolved";
              return (
                <button type="button" key={value} className="day" data-today={value === today} aria-pressed={day === value} aria-label={`${formatDate(value)}${due.length ? `, ${due.length} follow-up(s)` : ""}`} onClick={() => pickDay(value)}>
                  {i + 1}
                  {due.length > 0 && <i className={tone} />}
                </button>
              );
            })}
          </div>
          <p className="fine mt-3">Dots mark due dates. Select a day to see its follow-ups.</p>
        </section>

        <form onSubmit={props.onSubmit} id="follow-up-form" className="glass p-5 md:p-6">
          <h2 className="panel-title">{editingId ? "Edit follow-up" : "Schedule a follow-up"}</h2>
          <p className="panel-sub">Set a personal reminder date for a complaint you are tracking.</p>
          <div className="mt-4 space-y-3">
            <FormField label="Complaint">
              <select required value={props.complaintId} onChange={(e) => props.setComplaintId(e.target.value)} className="field">
                <option value="">Choose a complaint</option>
                {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </FormField>
            <FormField label="Due date">
              <input required type="date" min={today} value={props.dueDate} onChange={(e) => props.setDueDate(e.target.value)} className="field" />
            </FormField>
            <FormField label="Note (optional)">
              <textarea value={props.note} onChange={(e) => props.setNote(e.target.value)} rows={2} maxLength={1000} placeholder="e.g. Call the department or check for a reply" className="field resize-y" />
            </FormField>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={saving || complaints.length === 0} className="btn btn-primary">{saving ? "Saving..." : editingId ? "Save changes" : "Add follow-up"}</button>
            {editingId && <button type="button" className="btn" onClick={props.onCancelEdit}>Cancel edit</button>}
          </div>
          <p className="fine mt-3">These are in-app tracking reminders. No email or push notification is sent.</p>
          {complaints.length === 0 && <p className="mt-2 text-xs text-[var(--progress)]">Record a complaint before scheduling a follow-up.</p>}
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="panel-title">{day ? `Due ${formatDate(day)}` : "Follow-up tasks"}</h2>
        <div className="flex flex-wrap gap-2">
          {["Active", "Overdue", "Completed", "All"].map((value) => (
            <button key={value} type="button" className="chip" aria-pressed={!day && filter === value} onClick={() => { setDay(""); setFilter(value); }}>{value}</button>
          ))}
          <button type="button" className="btn btn-sm" onClick={props.onRefresh}>Refresh</button>
        </div>
      </div>

      {!ready ? <Skeleton /> : visible.length === 0 ? (
        <div className="glass"><EmptyState icon="planner" title={day ? "Nothing due on this day" : `No ${filter.toLowerCase()} follow-ups`} hint="Schedule a follow-up above to keep your next action organized." /></div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => {
            const linked = complaints.find((c) => c.id === item.complaint_id);
            const overdue = isOverdue(item);
            const tone = item.is_completed ? "tone-resolved" : overdue ? "tone-danger" : "tone-submitted";
            return (
              <li key={item.id} className={`glass lift enter flex flex-col p-5 ${tone}`}>
                <div className="flex items-start gap-3">
                  <span className="icon-tile"><Icon name={item.is_completed ? "check" : overdue ? "alert" : "clock"} /></span>
                  <div className="min-w-0 flex-1">
                    <p className={`break-words font-semibold ${item.is_completed ? "text-[var(--muted)] line-through" : ""}`}>{linked?.title ?? "Complaint record"}</p>
                    <p className="meta">Due {formatDate(item.due_date)} · {linked?.department ?? "Department not available"}</p>
                  </div>
                  <span className="badge">{item.is_completed ? "Completed" : overdue ? "Overdue" : "Upcoming"}</span>
                </div>
                {item.note && <p className="meta mt-3 whitespace-pre-wrap break-words">{item.note}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-sm" onClick={() => { props.onEdit(item); document.getElementById("follow-up-form")?.scrollIntoView({ block: "center" }); }}>Edit</button>
                  <button type="button" className="btn btn-sm" onClick={() => props.onToggle(item)}>{item.is_completed ? "Reopen" : "Mark complete"}</button>
                  <button type="button" className="btn btn-sm btn-danger ml-auto" onClick={() => props.onDelete(item)}>Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
