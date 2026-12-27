"use client";

import { useState } from "react";
import { Icon } from "../Icons";
import { EmptyState, FormField, Status, statusMeta, statuses } from "../ui";
import { formatDate } from "../format";
import type { Complaint } from "../types";

type Props = {
  complaints: Complaint[];
  onExportCSV: (list: Complaint[]) => void;
  onExportPDF: (complaint: Complaint) => void;
};

export default function Reports({ complaints, onExportCSV, onExportPDF }: Props) {
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const list = complaints.filter((c) =>
    (status === "All" || c.status === status) &&
    (category === "All" || c.category === category) &&
    (!from || (c.date && c.date >= from)) &&
    (!to || (c.date && c.date <= to)),
  );
  const categories = [...new Set(complaints.map((c) => c.category))].sort();
  const departments = Object.entries(
    list.reduce<Record<string, number>>((all, c) => ({ ...all, [c.department]: (all[c.department] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const filtered = status !== "All" || category !== "All" || from || to;

  return (
    <div className="space-y-5">
      <section className="glass p-5 md:p-6">
        <h2 className="panel-title">Filter your records</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Status">
            <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option>All</option>{statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField label="Category">
            <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>All</option>{categories.map((s) => <option key={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField label="Submitted from"><input type="date" className="field" value={from} onChange={(e) => setFrom(e.target.value)} /></FormField>
          <FormField label="Submitted to"><input type="date" className="field" value={to} onChange={(e) => setTo(e.target.value)} /></FormField>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" disabled={list.length === 0} onClick={() => onExportCSV(list)}><Icon name="download" />Export CSV ({list.length})</button>
          {filtered && <button type="button" className="btn" onClick={() => { setStatus("All"); setCategory("All"); setFrom(""); setTo(""); }}>Clear filters</button>}
          <span className="meta">{list.length} of {complaints.length} record(s) selected</span>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass p-5 md:p-6">
          <h2 className="panel-title">By status</h2>
          <ul className="mt-4 flex h-40 items-end gap-3">
            {statuses.map((s) => {
              const value = list.filter((c) => c.status === s).length;
              return (
                <li key={s} className={`flex h-full flex-1 flex-col items-center justify-end gap-2 ${statusMeta[s].tone}`}>
                  <span className="text-sm font-semibold tabular-nums">{value}</span>
                  <span aria-hidden="true" className="w-full max-w-12 rounded-t-lg bg-[var(--tone)]" style={{ height: `${list.length ? (value / list.length) * 65 : 0}%`, minHeight: 3 }} />
                  <span className="fine text-center">{s}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="glass p-5 md:p-6">
          <h2 className="panel-title">By department</h2>
          {departments.length === 0 ? <p className="meta mt-4">No records match.</p> : (
            <ul className="mt-4 space-y-3">
              {departments.map(([name, value]) => (
                <li key={name}>
                  <div className="meta flex justify-between gap-3"><span className="truncate">{name}</span><span className="tabular-nums">{value}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-[var(--ice)]" style={{ width: `${(value / list.length) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="glass p-5 md:p-6">
        <h2 className="panel-title">Case summaries</h2>
        <p className="panel-sub">Open a print-ready report, then choose “Save as PDF” in the print dialog.</p>
        {list.length === 0 ? (
          <EmptyState icon="reports" title={complaints.length ? "No records match these filters" : "Nothing to export yet"} hint={complaints.length ? "Adjust or clear the filters above." : "Create a complaint record before exporting reports."} />
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.07]">
            {list.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1 basis-52">
                  <p className="truncate text-sm font-semibold">{item.title}</p>
                  <p className="meta">{item.department} · {item.category} · {formatDate(item.date)}</p>
                </div>
                <Status status={item.status} />
                <button type="button" className="btn btn-sm" onClick={() => onExportPDF(item)}>PDF summary</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="fine">Exports contain only records available to your signed-in account. PDF summaries list evidence filenames and metadata, not file contents. CivicTrack does not independently verify complaint status or authority communications.</p>
    </div>
  );
}
