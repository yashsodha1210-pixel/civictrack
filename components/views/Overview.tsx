import { Icon, type IconName } from "../Icons";
import { EmptyState, Skeleton, Status, statusMeta, statuses } from "../ui";
import { formatDate, formatDateTime } from "../format";
import type { Complaint, TimelineItem } from "../types";

type Props = {
  userName: string;
  complaints: Complaint[];
  timelineItems: TimelineItem[];
  timelineReady: boolean;
  dueCount: number;
  onRecord: () => void;
  onOpen: (id: string) => void;
  onNavigate: (label: string) => void;
  onFilterStatus: (status: string) => void;
};

export default function Overview({ userName, complaints, timelineItems, timelineReady, dueCount, onRecord, onOpen, onNavigate, onFilterStatus }: Props) {
  const total = complaints.length;
  const count = (status: string) => complaints.filter((c) => c.status === status).length;
  const stats: { label: string; value: number; icon: IconName; tone: string; note: string }[] = [
    { label: "Total complaints", value: total, icon: "complaint", tone: "tone-submitted", note: "All recorded cases" },
    { label: "Open cases", value: total - count("Resolved"), icon: "clock", tone: "tone-progress", note: "Awaiting closure" },
    { label: "In progress", value: count("In Progress"), icon: "timeline", tone: "tone-draft", note: "Currently being tracked" },
    { label: "Resolved", value: count("Resolved"), icon: "check", tone: "tone-resolved", note: "Marked resolved by you" },
  ];
  const slices = statuses.reduce<
    { status: (typeof statuses)[number]; share: number; offset: number }[]
  >((all, status) => {
    const previous = all.reduce((sum, item) => sum + item.share, 0);
    const value = count(status);

    all.push({
      status,
      share: total > 0 ? (value / total) * 100 : 0,
      offset: previous,
    });

    return all;
  }, []);
  const categories = Object.entries(
    complaints.reduce<Record<string, number>>((all, c) => ({ ...all, [c.category]: (all[c.category] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="space-y-5">
      <section className="glass enter p-5 md:p-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-semibold tracking-tight md:text-4xl">Welcome, {userName}</h1>
            <p className="panel-sub">
              {dueCount > 0
                ? `${dueCount} follow-up${dueCount === 1 ? " is" : "s are"} due or overdue.`
                : "Keep track of every complaint, response and next step."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {dueCount > 0 && <button type="button" className="btn" onClick={() => onNavigate("Follow-up Planner")}><Icon name="planner" />Open planner</button>}
            <button type="button" className="btn btn-primary" onClick={onRecord}><Icon name="plus" />Record a complaint</button>
          </div>
        </div>
        <div className="track mt-8" aria-label="Cases by stage, from complaint to closure">
          {statuses.map((status) => (
            <button type="button" key={status} className={statusMeta[status].tone} onClick={() => onFilterStatus(status)}>
              <span className="block text-2xl font-semibold tabular-nums">{count(status)}</span>
              <span className="meta block">{status}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:gap-5">
        {stats.map((stat) => (
          <div key={stat.label} className={`glass lift enter flex items-center gap-4 p-4 md:p-5 ${stat.tone}`} style={{ borderTopColor: "var(--tone)" }}>
            <span className="icon-tile"><Icon name={stat.icon} size={20} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{stat.label}</p>
              <p className="meta">{stat.note}</p>
            </div>
            <p className="text-3xl font-semibold tabular-nums">{stat.value.toString().padStart(2, "0")}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="glass p-5 md:p-6">
          <h2 className="panel-title">Analytics</h2>
          <p className="panel-sub">Calculated from your saved records</p>
          {total === 0 ? (
            <EmptyState icon="reports" title="No data yet" hint="Charts appear once you record a complaint." />
          ) : (
            <>
              <div className="mt-5 flex flex-wrap items-center gap-6">
                <svg viewBox="0 0 42 42" className="h-36 w-36" role="img" aria-label={statuses.map((s) => `${s}: ${count(s)}`).join(", ")}>
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--line)" strokeWidth="4" />
                  {slices.filter((s) => s.share > 0).map((s) => (
                    <circle key={s.status} className={statusMeta[s.status].tone} cx="21" cy="21" r="15.915" fill="none" stroke="var(--tone)" strokeWidth="4" strokeDasharray={`${s.share} ${100 - s.share}`} strokeDashoffset={25 - s.offset} />
                  ))}
                  <text x="21" y="23.5" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="600">{total}</text>
                </svg>
                <ul className="min-w-[160px] flex-1 space-y-2">
                  {statuses.map((status) => (
                    <li key={status} className="flex items-center justify-between gap-3">
                      <Status status={status} />
                      <span className="text-sm tabular-nums">{count(status)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <h3 className="mt-6 text-sm font-semibold">By category</h3>
              <ul className="mt-3 space-y-3">
                {categories.map(([name, value]) => (
                  <li key={name}>
                    <div className="meta flex justify-between"><span>{name}</span><span className="tabular-nums">{value}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-[var(--ice)]" style={{ width: `${(value / total) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="glass p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="panel-title">Recent activity</h2>
            <button type="button" className="link" onClick={() => onNavigate("Timeline & History")}>View history</button>
          </div>
          {!timelineReady ? (
            <div className="mt-4"><Skeleton rows={4} height={52} /></div>
          ) : timelineItems.length === 0 ? (
            <EmptyState icon="timeline" title="No activity yet" hint="Status changes and case updates will appear here." />
          ) : (
            <ol className="timeline mt-3">
              {timelineItems.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <span className="icon-tile"><Icon name="timeline" size={16} /></span>
                  <button type="button" className="min-w-0 text-left" onClick={() => onOpen(item.complaint_id)}>
                    <span className="block text-sm font-medium">{item.update_type}</span>
                    <span className="meta block truncate">{complaints.find((c) => c.id === item.complaint_id)?.title ?? "Complaint record"}</span>
                    <span className="fine block">{formatDateTime(item.recorded_at)}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="glass p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="panel-title">Recent complaints</h2>
          <button type="button" className="link" onClick={() => onNavigate("My Complaints")}>View all complaints</button>
        </div>
        {total === 0 ? (
          <EmptyState icon="complaint" title="Your workspace is ready" hint="Record your first complaint to get started.">
            <button type="button" className="btn btn-primary" onClick={onRecord}><Icon name="plus" />Record a complaint</button>
          </EmptyState>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.07]">
            {complaints.slice(0, 5).map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onOpen(c.id)} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3 text-left hover:bg-white/[0.05]">
                  <span className="min-w-0 flex-1 basis-52">
                    <span className="block text-sm font-medium">{c.title}</span>
                    <span className="meta block">{c.department} · {c.reference === "Not provided" ? "No reference yet" : c.reference} · {formatDate(c.date)}</span>
                  </span>
                  <Status status={c.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="fine mt-4">Records and statuses are user-entered. CivicTrack does not independently verify government complaint status.</p>
      </section>
    </div>
  );
}
