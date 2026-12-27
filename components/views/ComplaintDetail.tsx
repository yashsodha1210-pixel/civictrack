import { Icon } from "../Icons";
import { EmptyState, Modal, Skeleton, Status, statuses } from "../ui";
import { formatDate, formatDateTime, formatFileSize } from "../format";
import type { Complaint, ComplaintStatus, EvidenceItem, FollowUpItem, TimelineItem } from "../types";

type Props = {
  complaint: Complaint;
  timeline: TimelineItem[];
  timelineReady: boolean;
  evidence: EvidenceItem[];
  evidenceReady: boolean;
  followUps: FollowUpItem[];
  error: string;
  onClose: () => void;
  onStatus: (id: string, status: ComplaintStatus) => void;
  onOpenEvidence: (item: EvidenceItem) => void;
  onExport: (complaint: Complaint) => void;
  onPrepare: (complaint: Complaint) => void;
  onGo: (label: string) => void;
};

export default function ComplaintDetail({ complaint: c, timeline, timelineReady, evidence, evidenceReady, followUps, error, onClose, onStatus, onOpenEvidence, onExport, onPrepare, onGo }: Props) {
  const facts = [
    ["Department", c.department],
    ["Category", c.category],
    ["Reference number", c.reference],
    ["Submission date", formatDate(c.date)],
    ["Submission stage", c.submissionStage],
    ["Submission channel", c.submissionChannel || "Not provided"],
  ];

  return (
    <Modal full label={`Complaint details: ${c.title}`} onClose={onClose}>
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="btn" onClick={onClose}><Icon name="chevronLeft" />Back</button>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => onPrepare(c)}>Prepare document</button>
            <button type="button" className="btn btn-primary" onClick={() => onExport(c)}><Icon name="download" />PDF summary</button>
          </div>
        </div>
        {error && <p role="alert" className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]">{error}</p>}

        <section className="glass p-5 md:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <Status status={c.status} />
            <select value={c.status} onChange={(e) => onStatus(c.id, e.target.value as ComplaintStatus)} className="field !min-h-[34px] !w-auto !py-1 !text-xs" aria-label="Update status">
              {statuses.map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
          <h1 className="mt-4 break-words text-2xl font-semibold md:text-3xl">{c.title}</h1>
          <p className="mt-3 max-w-3xl whitespace-pre-wrap break-words text-sm leading-6 text-[var(--muted)]">{c.description || "No description provided."}</p>
          <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0"><dt className="fine">{label}</dt><dd className="break-words text-sm">{value}</dd></div>
            ))}
          </dl>
          {c.officialUrl && <a href={c.officialUrl} target="_blank" rel="noopener noreferrer" className="link mt-5 inline-flex items-center gap-2">Open official link<Icon name="external" size={14} /></a>}
          <p className="fine mt-4">Status is manually recorded by you and is not verified by any government authority.</p>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
          <section className="glass p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="panel-title">Timeline</h2>
              <button type="button" className="link" onClick={() => onGo("Timeline & History")}>Add an update</button>
            </div>
            {!timelineReady ? <div className="mt-4"><Skeleton /></div> : timeline.length === 0 ? (
              <EmptyState icon="timeline" title="No entries yet" hint="Record replies and events to build this case's history." />
            ) : (
              <ol className="timeline mt-3">
                {timeline.map((item) => (
                  <li key={item.id}>
                    <span className="icon-tile"><Icon name="timeline" size={16} /></span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.update_type}</p>
                      <p className="fine">{formatDateTime(item.recorded_at)}</p>
                      <p className="meta mt-1 whitespace-pre-wrap break-words">{item.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="space-y-5">
            <section className="glass p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="panel-title">Evidence</h2>
                <button type="button" className="link" onClick={() => onGo("Evidence Vault")}>Upload</button>
              </div>
              {!evidenceReady ? <div className="mt-4"><Skeleton rows={2} height={48} /></div> : evidence.length === 0 ? (
                <EmptyState icon="vault" title="No files attached" hint="Upload photos or PDFs in the Evidence Vault." />
              ) : (
                <ul className="mt-3 space-y-2">
                  {evidence.map((item) => (
                    <li key={item.id}>
                      <button type="button" className="flex w-full items-center gap-3 rounded-xl border border-white/10 p-3 text-left hover:bg-white/[0.06]" onClick={() => onOpenEvidence(item)}>
                        <span className="icon-tile"><Icon name="vault" /></span>
                        <span className="min-w-0"><span className="block truncate text-sm">{item.file_name}</span><span className="fine block">{formatFileSize(item.file_size)}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="glass p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="panel-title">Follow-ups</h2>
                <button type="button" className="link" onClick={() => onGo("Follow-up Planner")}>Schedule</button>
              </div>
              {followUps.length === 0 ? <p className="meta mt-3">No follow-ups scheduled.</p> : (
                <ul className="mt-3 divide-y divide-white/10">
                  {followUps.map((item) => (
                    <li key={item.id} className="py-2">
                      <p className="text-sm">{formatDate(item.due_date)} <span className="fine">{item.is_completed ? "Completed" : "Open"}</span></p>
                      {item.note && <p className="meta break-words">{item.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </Modal>
  );
}
