"use client";

import { useState } from "react";
import { Icon } from "../Icons";
import { EmptyState, FormField, Skeleton } from "../ui";
import { formatDateTime } from "../format";
import type { Complaint, TimelineItem } from "../types";

type Props = {
  complaints: Complaint[];
  items: TimelineItem[];
  ready: boolean;
  filterId: string;
  setFilterId: (value: string) => void;
  formComplaintId: string;
  setFormComplaintId: (value: string) => void;
  type: string;
  setType: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  recordedAt: string;
  setRecordedAt: (value: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onDelete: (item: TimelineItem) => void;
  onRefresh: () => void;
};

export default function Timeline(props: Props) {
  const { complaints, items, ready, filterId, saving } = props;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const visible = items.filter((item) => filterId === "All" || item.complaint_id === filterId);
  const allOpen = visible.length > 0 && visible.every((item) => open[item.id]);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.5fr]">
      <form onSubmit={props.onSubmit} className="glass space-y-3 p-5 md:p-6">
        <div>
          <h2 className="panel-title">Record a case update</h2>
          <p className="panel-sub">Add submissions, authority replies and other events to your case history.</p>
        </div>
        <FormField label="Complaint">
          <select required value={props.formComplaintId} onChange={(e) => props.setFormComplaintId(e.target.value)} className="field">
            <option value="">Choose a complaint</option>
            {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </FormField>
        <FormField label="Event type">
          <select value={props.type} onChange={(e) => props.setType(e.target.value)} className="field">
            <option>Personal note</option>
            <option>Submission</option>
            <option>Authority reply</option>
            <option>Status update</option>
            <option>Follow-up</option>
            <option>Resolution</option>
          </select>
        </FormField>
        <FormField label="Event date and time">
          <input required type="datetime-local" value={props.recordedAt} onChange={(e) => props.setRecordedAt(e.target.value)} className="field" />
        </FormField>
        <FormField label="What happened">
          <textarea required value={props.description} onChange={(e) => props.setDescription(e.target.value)} rows={4} maxLength={3000} placeholder="e.g. Received a reply saying the issue is under review" className="field resize-y" />
        </FormField>
        <button type="submit" disabled={saving || complaints.length === 0} className="btn btn-primary">{saving ? "Saving..." : "Add timeline entry"}</button>
        <p className="fine">Entries are manually recorded by you; CivicTrack does not verify authority communications.</p>
        {complaints.length === 0 && <p className="text-xs text-[var(--progress)]">Record a complaint before adding timeline events.</p>}
      </form>

      <section className="glass min-w-0 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="panel-title">Case activity history</h2>
            <p className="panel-sub">Newest events first</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={filterId} onChange={(e) => props.setFilterId(e.target.value)} className="field !w-[200px]" aria-label="Filter history by complaint">
              <option value="All">All complaints</option>
              {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
            <button type="button" className="btn btn-sm" onClick={() => setOpen(allOpen ? {} : Object.fromEntries(visible.map((i) => [i.id, true])))}>{allOpen ? "Collapse all" : "Expand all"}</button>
            <button type="button" className="btn btn-sm" onClick={props.onRefresh}>Refresh</button>
          </div>
        </div>

        {!ready ? <div className="mt-4"><Skeleton /></div> : visible.length === 0 ? (
          <EmptyState icon="timeline" title="No timeline entries yet" hint="Add an update to build a chronological record of this complaint." />
        ) : (
          <ol className="timeline mt-4">
            {visible.map((item) => {
              const linked = complaints.find((c) => c.id === item.complaint_id);
              const expanded = !!open[item.id];
              return (
                <li key={item.id}>
                  <span className="icon-tile"><Icon name="timeline" size={16} /></span>
                  <div className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/[0.03]">
                    <button type="button" className="flex w-full items-center gap-3 p-3 text-left" aria-expanded={expanded} onClick={() => setOpen((all) => ({ ...all, [item.id]: !expanded }))}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{item.update_type}</span>
                        <span className="meta block truncate">{linked?.title ?? "Complaint record"}</span>
                        <span className="fine block">{formatDateTime(item.recorded_at)}</span>
                      </span>
                      <Icon name="chevronDown" className={expanded ? "rotate-180" : ""} />
                    </button>
                    {expanded && (
                      <div className="enter border-t border-white/10 p-3">
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">{item.description}</p>
                        <button type="button" className="btn btn-sm btn-danger mt-3" onClick={() => props.onDelete(item)}>Delete entry</button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
