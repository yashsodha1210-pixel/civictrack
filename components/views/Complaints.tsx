import { Icon } from "../Icons";
import { EmptyState, Status, statusMeta, statuses } from "../ui";
import { formatDate } from "../format";
import type { Complaint, ComplaintStatus } from "../types";

type Props = {
  complaints: Complaint[];
  visible: Complaint[];
  search: string;
  setSearch: (value: string) => void;
  filter: string;
  setFilter: (value: string) => void;
  onOpen: (id: string) => void;
  onStatus: (id: string, status: ComplaintStatus) => void;
  onRecord: () => void;
};

export default function Complaints({ complaints, visible, search, setSearch, filter, setFilter, onOpen, onStatus, onRecord }: Props) {
  return (
    <div className="space-y-5">
      <div className="glass flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="search min-w-0 flex-1">
          <Icon name="search" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, department or reference" aria-label="Search complaints" className="field" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {["All", ...statuses].map((value) => (
            <button type="button" key={value} className="chip" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>
          ))}
        </div>
      </div>

      <p className="meta" role="status">{visible.length} of {complaints.length} complaint(s)</p>

      {visible.length === 0 ? (
        <div className="glass">
          {complaints.length === 0 ? (
            <EmptyState icon="complaint" title="No complaints yet" hint="Record your first complaint to start tracking it.">
              <button type="button" className="btn btn-primary" onClick={onRecord}><Icon name="plus" />Record a complaint</button>
            </EmptyState>
          ) : (
            <EmptyState icon="search" title="No matching complaints" hint="Try a different search or status.">
              <button type="button" className="btn" onClick={() => { setSearch(""); setFilter("All"); }}>Clear filters</button>
            </EmptyState>
          )}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {visible.map((c) => (
            <li key={c.id} className={`glass lift enter flex min-w-0 flex-col p-5 ${statusMeta[c.status]?.tone ?? "tone-draft"}`} style={{ borderTopColor: "var(--tone)" }}>
              <div className="flex items-center justify-between gap-3">
                <Status status={c.status} />
                <span className="meta">{c.category}</span>
              </div>
              <h2 className="mt-4 break-words text-base font-semibold">{c.title}</h2>
              <p className="meta mt-1">{c.department}</p>
              {c.description && <p className="meta mt-3 line-clamp-2 break-words">{c.description}</p>}
              <dl className="mb-4 mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div className="min-w-0"><dt className="fine">Reference</dt><dd className="break-words text-xs">{c.reference}</dd></div>
                <div><dt className="fine">Submitted</dt><dd className="text-xs">{formatDate(c.date)}</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                <select value={c.status} onChange={(e) => onStatus(c.id, e.target.value as ComplaintStatus)} className="field !min-h-[34px] !w-auto !py-1 !text-xs" aria-label={`Update status for ${c.title}`}>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
                <button type="button" className="btn btn-sm ml-auto" onClick={() => onOpen(c.id)} aria-label={`View details for ${c.title}`}>View details</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
