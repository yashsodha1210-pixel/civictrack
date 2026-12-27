"use client";

import { useState } from "react";
import { Icon } from "../Icons";
import { EmptyState, FormField } from "../ui";
import type { Complaint } from "../types";

type Props = {
  complaints: Complaint[];
  onPrepare: (complaint: Complaint) => void;
  recordId: string;
  onSelect: (id: string) => void;
  stage: string;
  setStage: (value: string) => void;
  date: string;
  setDate: (value: string) => void;
  reference: string;
  setReference: (value: string) => void;
  channel: string;
  setChannel: (value: string) => void;
  saving: boolean;
  onSave: (e: React.FormEvent<HTMLFormElement>) => void;
};

const steps = ["Prepare", "Submit externally", "Record and track"];

export default function Guide(props: Props) {
  const { complaints } = props;
  const [step, setStep] = useState(0);

  return (
    <div className="space-y-5">
      <section className="glass p-5 md:p-6">
        <h2 className="panel-title">Prepare here. Submit through the official channel.</h2>
        <p className="panel-sub max-w-3xl">CivicTrack stores your draft and prepares a printable document. You open the official website or visit the authority and submit it yourself.</p>
        <ol className="mt-5 grid gap-2 sm:grid-cols-3">
          {steps.map((name, index) => (
            <li key={name}>
              <button type="button" className="btn w-full !justify-start" aria-current={step === index ? "step" : undefined} style={step === index ? { borderColor: "var(--ice)", background: "rgba(110,201,245,.2)" } : undefined} onClick={() => setStep(index)}>
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-current text-xs">{index + 1}</span>{name}
              </button>
            </li>
          ))}
        </ol>
      </section>

      {step < 2 ? (
        <section key={step} className="glass enter p-5 md:p-6">
          <h2 className="panel-title">{step === 0 ? "Prepare a complaint document" : "Submit it yourself"}</h2>
          <p className="panel-sub">{step === 0 ? "Choose a saved case to generate a print-ready representation. Review it and add your personal details." : "Use the official portal, email or in-person channel. Ask for an acknowledgement or reference number."}</p>
          {complaints.length === 0 ? <EmptyState icon="complaint" title="No complaints yet" hint="Record a complaint first to prepare its document." /> : (
            <ul className="mt-3 divide-y divide-white/[0.07]">
              {complaints.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1 basis-52">
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="meta">{item.department} · {item.submissionStage}</p>
                  </div>
                  {step === 0 ? (
                    <button type="button" className="btn btn-sm" onClick={() => props.onPrepare(item)}>Prepare / Print PDF</button>
                  ) : item.officialUrl ? (
                    <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Open official channel<Icon name="external" size={14} /></a>
                  ) : (
                    <span className="fine">No official link saved</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn btn-primary mt-4" onClick={() => setStep(step + 1)}>Next: {steps[step + 1].toLowerCase()}</button>
        </section>
      ) : (
        <form onSubmit={props.onSave} className="glass enter p-5 md:p-6">
          <h2 className="panel-title">Record your external submission</h2>
          <p className="panel-sub">Only change this after you have actually submitted outside CivicTrack. These details are not verified.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <FormField label="Complaint" className="md:col-span-2">
              <select required value={props.recordId} onChange={(e) => props.onSelect(e.target.value)} className="field">
                <option value="">Choose a complaint</option>
                {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </FormField>
            <FormField label="Submission stage">
              <select value={props.stage} onChange={(e) => props.setStage(e.target.value)} className="field">
                <option>Draft</option><option>Prepared</option><option>Submitted externally</option><option>Acknowledged</option>
              </select>
            </FormField>
            <FormField label="Submission date"><input type="date" value={props.date} onChange={(e) => props.setDate(e.target.value)} className="field" /></FormField>
            <FormField label="Acknowledgement / reference number"><input value={props.reference} onChange={(e) => props.setReference(e.target.value)} maxLength={150} className="field" /></FormField>
            <FormField label="Channel used"><input value={props.channel} onChange={(e) => props.setChannel(e.target.value)} maxLength={250} placeholder="Portal, email, office" className="field" /></FormField>
          </div>
          <button type="submit" disabled={props.saving || !props.recordId} className="btn btn-primary mt-4">{props.saving ? "Saving..." : "Save submission record"}</button>
        </form>
      )}

      <p className="glass p-4 text-xs leading-5 text-[var(--progress)]">CivicTrack is not a government portal. It does not send complaints, access government accounts, or verify submission, acknowledgement or status. Check official links yourself.</p>
    </div>
  );
}
