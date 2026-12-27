import { Icon } from "../Icons";
import { EmptyState, FormField, Skeleton } from "../ui";
import { formatDate, formatFileSize } from "../format";
import type { Complaint, EvidenceItem } from "../types";

type Props = {
  complaints: Complaint[];
  evidence: EvidenceItem[];
  ready: boolean;
  previews: Record<string, string>;
  selectedComplaintId: string;
  setSelectedComplaintId: (value: string) => void;
  uploading: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpen: (item: EvidenceItem) => void;
  onDelete: (item: EvidenceItem) => void;
  onRefresh: () => void;
};

export default function EvidenceVault({ complaints, evidence, ready, previews, selectedComplaintId, setSelectedComplaintId, uploading, onUpload, onOpen, onDelete, onRefresh }: Props) {
  return (
    <div className="space-y-5">
      <section className="glass p-5 md:p-6">
        <h2 className="panel-title">Upload evidence</h2>
        <p className="panel-sub">Files stay private and are opened through temporary secure links.</p>
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
          <FormField label="Complaint" className="min-w-0 flex-1">
            <select value={selectedComplaintId} onChange={(e) => setSelectedComplaintId(e.target.value)} className="field">
              <option value="">Select a complaint</option>
              {complaints.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </FormField>
          <label className={`btn btn-primary min-h-[44px] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 ${uploading ? "pointer-events-none opacity-60" : ""}`}>
            <Icon name="upload" />{uploading ? "Uploading..." : "Upload file"}
            <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" className="sr-only" disabled={uploading || complaints.length === 0} onChange={onUpload} />
          </label>
        </div>
        <p className="fine mt-3">JPG, PNG, WebP or PDF, up to 10 MB per file.</p>
      </section>

      <div className="flex items-center justify-between gap-3">
        <h2 className="panel-title">Your files <span className="meta">({evidence.length})</span></h2>
        <button type="button" className="btn btn-sm" onClick={onRefresh}>Refresh</button>
      </div>

      {!ready ? <Skeleton rows={3} height={110} /> : evidence.length === 0 ? (
        <div className="glass"><EmptyState icon="vault" title="No evidence uploaded yet" hint="Select a complaint and upload a supporting photo or document." /></div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {evidence.map((item) => {
            const complaint = complaints.find((c) => c.id === item.complaint_id);
            const preview = previews[item.file_path];
            return (
              <li key={item.id} className="glass lift enter flex min-w-0 flex-col overflow-hidden">
                <button type="button" onClick={() => onOpen(item)} aria-label={`Open ${item.file_name}`} className="flex h-36 items-center justify-center bg-black/25">
                  {preview ? (
                    // Signed private URL, so next/image optimisation is not used.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-2 text-[var(--ice)]">
                      <Icon name={item.file_type === "application/pdf" ? "complaint" : "vault"} size={34} />
                      <span className="text-xs font-semibold">{item.file_type === "application/pdf" ? "PDF document" : "Image"}</span>
                    </span>
                  )}
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <p className="truncate text-sm font-semibold" title={item.file_name}>{item.file_name}</p>
                  <p className="meta mt-1 truncate">{complaint?.title ?? "Complaint"}</p>
                  <p className="fine">{formatFileSize(item.file_size)} · {formatDate(item.created_at?.slice(0, 10) ?? null)}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="btn btn-sm flex-1" onClick={() => onOpen(item)}>Open / Download</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => onDelete(item)}>Delete</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
