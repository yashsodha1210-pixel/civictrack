"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Particles from "@/components/Particles";
import TeamCodex from "@/components/TeamCodex";
import { Icon, type IconName } from "@/components/Icons";
import { FormField, Modal, Skeleton } from "@/components/ui";
import { formatDate, formatFileSize } from "@/components/format";
import type { Complaint, ComplaintStatus, EvidenceItem, FollowUpItem, TimelineItem } from "@/components/types";
import Overview from "@/components/views/Overview";
import Complaints from "@/components/views/Complaints";
import ComplaintDetail from "@/components/views/ComplaintDetail";
import EvidenceVault from "@/components/views/EvidenceVault";
import Planner from "@/components/views/Planner";
import Timeline from "@/components/views/Timeline";
import Reports from "@/components/views/Reports";
import Guide from "@/components/views/Guide";
import Profile from "@/components/views/Profile";

type ComplaintRow = {
  id: string;
  title: string;
  description: string | null;
  department: string;
  category: string | null;
  reference_number: string | null;
  official_url: string | null;
  status: string;
  submission_date: string | null;
  submission_stage?: string | null;
  submission_channel?: string | null;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

const navigation: { label: string; icon: IconName }[] = [
  { label: "Overview", icon: "overview" },
  { label: "My Complaints", icon: "complaint" },
  { label: "Evidence Vault", icon: "vault" },
  { label: "Follow-up Planner", icon: "planner" },
  { label: "Timeline & History", icon: "timeline" },
  { label: "Reports & Export", icon: "reports" },
  { label: "Submission Guide", icon: "guide" },
  { label: "Profile & Settings", icon: "profile" },
];

function mapComplaint(row: ComplaintRow): Complaint {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    department: row.department,
    category: row.category ?? "Other",
    reference: row.reference_number ?? "Not provided",
    officialUrl: row.official_url ?? "",
    status: row.status as ComplaintStatus,
    date: row.submission_date ?? "",
    followUp: "Not scheduled",
    submissionStage: row.submission_stage ?? "Draft",
    submissionChannel: row.submission_channel ?? "",
  };
}

export default function Home() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [activeNav, setActiveNav] = useState("Overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activity, setActivity] = useState<{ id: number; message: string; time: string; read: boolean }[]>([]);
  const [detailId, setDetailId] = useState("");
  const [loaded, setLoaded] = useState({ timeline: false, evidence: false, followUps: false });
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [confirmRequest, setConfirmRequest] = useState<{ message: string; resolve: (ok: boolean) => void } | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userName, setUserName] = useState("My Workspace");
  const [userEmail, setUserEmail] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileDateFormat, setProfileDateFormat] = useState("DD/MM/YYYY");
  const [savingProfile, setSavingProfile] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [selectedComplaintId, setSelectedComplaintId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [followUpComplaintId, setFollowUpComplaintId] = useState("");
  const [followUpDueDate, setFollowUpDueDate] = useState("");
  const [followUpNote, setFollowUpNote] = useState("");
  const [followUpFilter, setFollowUpFilter] = useState("Active");
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [editingFollowUpId, setEditingFollowUpId] = useState<string | null>(null);
  const [timelineItems, setTimelineItems] = useState<TimelineItem[]>([]);
  const [timelineComplaintId, setTimelineComplaintId] = useState("All");
  const [timelineFormComplaintId, setTimelineFormComplaintId] = useState("");
  const [timelineType, setTimelineType] = useState("Personal note");
  const [timelineDescription, setTimelineDescription] = useState("");
  const [timelineRecordedAt, setTimelineRecordedAt] = useState("");
  const [savingTimeline, setSavingTimeline] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState("Other");
  const [reference, setReference] = useState("");
  const [submissionDate, setSubmissionDate] = useState("");
  const [officialUrl, setOfficialUrl] = useState("");
  const [submissionRecordId, setSubmissionRecordId] = useState("");
  const [submissionRecordDate, setSubmissionRecordDate] = useState("");
  const [submissionRecordReference, setSubmissionRecordReference] = useState("");
  const [submissionRecordChannel, setSubmissionRecordChannel] = useState("");
  const [submissionRecordStage, setSubmissionRecordStage] = useState("Draft");
  const [savingSubmission, setSavingSubmission] = useState(false);

  const noticeTimer = useRef(0);
  const showNotice = (message: string) => {
    setNotice(message);
    setActivity((list) => [{ id: Date.now(), message, time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), read: false }, ...list].slice(0, 10));
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  };

  const askConfirm = (message: string) => new Promise<boolean>((resolve) => setConfirmRequest({ message, resolve }));
  const answerConfirm = (ok: boolean) => {
    confirmRequest?.resolve(ok);
    setConfirmRequest(null);
  };

  // Desktop sidebar expands automatically on hover; no toggle button is required.
  useEffect(() => {
    const collapseForDesktop = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        setSidebarCollapsed(true);
        setSidebarHovered(false);
      }
    };
    collapseForDesktop();
    window.addEventListener("resize", collapseForDesktop);
    return () => window.removeEventListener("resize", collapseForDesktop);
  }, []);

  const loadComplaints = useCallback(async () => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  setError("");

    if (userError || !user) {
  setLoading(false);
  router.replace("/login");
  return;
}

    setUserEmail(user.email ?? "");
    setProfileName(user.user_metadata?.full_name || user.email?.split("@")[0] || "");
    setProfileDateFormat(user.user_metadata?.date_format || "DD/MM/YYYY");
    setUserName(
      user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "My Workspace"
    );

    const { data, error: queryError } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setComplaints([]);
    } else {
      setComplaints((data ?? []).map(mapComplaint));
    }

    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadComplaints();
      // Needed for the overview's recent activity and due reminders.
      void loadTimeline();
      void loadFollowUps();
    }, 0);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadComplaints]);

  // Short-lived signed links for image thumbnails in the private bucket.
  useEffect(() => {
    const paths = [...new Set(evidence.filter((item) => item.file_type?.startsWith("image/")).map((item) => item.file_path))];
    if (activeNav !== "Evidence Vault" || paths.length === 0) return;
    let cancelled = false;
    void supabase.storage.from("complaint-evidence").createSignedUrls(paths, 300).then(({ data }) => {
      if (cancelled || !data) return;
            setPreviews(
        Object.fromEntries(
          data
            .filter(
              (entry): entry is typeof entry & {
                path: string;
                signedUrl: string;
              } =>
                typeof entry.path === "string" &&
                typeof entry.signedUrl === "string"
            )
            .map((entry) => [entry.path, entry.signedUrl])
        )
      );
    });

    return () => {
      cancelled = true;
    };
  }, [activeNav, evidence, supabase]);

  function retry() {
    setError("");
    void loadComplaints();
    void loadTimeline();
    void loadFollowUps();
    void loadEvidence();
  }

  const counts = {
    total: complaints.length,
    open: complaints.filter((c) => c.status !== "Resolved").length,
    progress: complaints.filter((c) => c.status === "In Progress").length,
    resolved: complaints.filter((c) => c.status === "Resolved").length,
  };

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      const matchesSearch =
        `${c.title} ${c.department} ${c.reference} ${c.category}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesFilter = filter === "All" || c.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [complaints, search, filter]);

  async function addComplaint(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!title.trim() || !department.trim()) {
      setError("Please enter a complaint title and department.");
      return;
    }

    setSaving(true);
    setError("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setSaving(false);
      router.replace("/login");
      return;
    }

    const { data, error: insertError } = await supabase
      .from("complaints")
      .insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        department: department.trim(),
        category,
        reference_number: reference.trim() || null,
        submission_date: submissionDate || null,
        official_url: officialUrl.trim() || null,
        status: "Draft",
      })
      .select("*")
      .single();

    setSaving(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setComplaints((previous) => [mapComplaint(data), ...previous]);
    const { data: timelineAuth } = await supabase.auth.getUser();
    if (timelineAuth.user) {
      const { error: timelineInsertError } = await supabase.from("complaint_updates").insert({
        complaint_id: data.id,
        user_id: timelineAuth.user.id,
        update_type: "Complaint recorded",
        description: "Complaint record created in CivicTrack.",
        recorded_at: new Date().toISOString(),
      });
      if (timelineInsertError) console.error("Could not create initial timeline entry:", timelineInsertError.message);
    }

    setTitle("");
    setDescription("");
    setDepartment("");
    setCategory("Other");
    setReference("");
    setSubmissionDate(new Date().toISOString().slice(0, 10));
    setOfficialUrl("");

    setShowForm(false);
    showNotice("Complaint saved successfully.");
  }

  async function updateStatus(id: string, status: ComplaintStatus) {
    setError("");

    const { data, error: updateError } = await supabase
      .from("complaints")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      setError(updateError.message);
      return;
    }

    const previousComplaint = complaints.find((c) => c.id === id);
    setComplaints((previous) =>
      previous.map((c) => (c.id === id ? mapComplaint(data) : c))
    );

    const { data: authData } = await supabase.auth.getUser();
    if (authData.user) {
      const { error: timelineError } = await supabase.from("complaint_updates").insert({
        complaint_id: id,
        user_id: authData.user.id,
        update_type: "Status change",
        description: `Status changed from ${previousComplaint?.status ?? "Unknown"} to ${status}.`,
        recorded_at: new Date().toISOString(),
      });
      if (timelineError) setError(`Status was updated, but its timeline entry could not be saved: ${timelineError.message}`);
    }

    showNotice("Complaint status updated.");
  }

  async function loadFollowUps() {
    const { data, error: followUpError } = await supabase
      .from("follow_ups")
      .select("*")
      .order("due_date", { ascending: true });

    setLoaded((state) => ({ ...state, followUps: true }));

    if (followUpError) {
      setError(followUpError.message);
      return;
    }

    setFollowUps((data ?? []) as FollowUpItem[]);
  }

  async function addFollowUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!followUpComplaintId || !followUpDueDate) {
      setError("Select a complaint and follow-up date.");
      return;
    }

    setSavingFollowUp(true);
    setError("");

    const { data: authData, error: authError } = await supabase.auth.getUser();
    const user = authData.user;

    if (authError || !user) {
      setSavingFollowUp(false);
      router.replace("/login");
      return;
    }

    const followUpPayload = {
      complaint_id: followUpComplaintId,
      due_date: followUpDueDate,
      note: followUpNote.trim() || null,
    };
    const result = editingFollowUpId
      ? await supabase.from("follow_ups").update(followUpPayload).eq("id", editingFollowUpId).select("*").single()
      : await supabase.from("follow_ups").insert({ ...followUpPayload, user_id: user.id, is_completed: false }).select("*").single();

    setSavingFollowUp(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setFollowUps((items) => {
      const next = editingFollowUpId
        ? items.map((item) => item.id === editingFollowUpId ? result.data as FollowUpItem : item)
        : [...items, result.data as FollowUpItem];
      return next.sort((a, b) => a.due_date.localeCompare(b.due_date));
    });
    setFollowUpNote("");
    setFollowUpDueDate("");
    setEditingFollowUpId(null);
    showNotice(editingFollowUpId ? "Follow-up updated successfully." : "Follow-up scheduled successfully.");
  }

  async function toggleFollowUp(item: FollowUpItem) {
    const nextCompleted = !item.is_completed;
    const { error: updateError } = await supabase
      .from("follow_ups")
      .update({ is_completed: nextCompleted })
      .eq("id", item.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setFollowUps((items) => items.map((entry) => entry.id === item.id ? { ...entry, is_completed: nextCompleted } : entry));
    showNotice(nextCompleted ? "Follow-up marked complete." : "Follow-up reopened.");
  }

  async function deleteFollowUp(item: FollowUpItem) {
    if (!(await askConfirm("Delete this follow-up permanently?"))) return;

    const { error: deleteError } = await supabase
      .from("follow_ups")
      .delete()
      .eq("id", item.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setFollowUps((items) => items.filter((entry) => entry.id !== item.id));
    showNotice("Follow-up deleted.");
  }

  function exportComplaintsCSV(list: Complaint[] = complaints) {
    const headers = ["Title", "Description", "Department", "Category", "Reference Number", "Status", "Submission Date", "Official URL"];
    const rows = list.map((item) => [item.title, item.description, item.department, item.category, item.reference, item.status, item.date, item.officialUrl]);
    const csvCell = (value: string) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `civictrack-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showNotice("CSV export downloaded.");
  }

  async function exportComplaintPDF(complaint: Complaint) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Allow pop-ups for CivicTrack to create the printable PDF summary.");
      return;
    }

    setError("");
    const [timelineResult, evidenceResult, followUpResult] = await Promise.all([
      supabase.from("complaint_updates").select("update_type, description, recorded_at").eq("complaint_id", complaint.id).order("recorded_at", { ascending: true }),
      supabase.from("evidence").select("file_name, file_type, file_size, created_at").eq("complaint_id", complaint.id).order("created_at", { ascending: true }),
      supabase.from("follow_ups").select("due_date, note, is_completed").eq("complaint_id", complaint.id).order("due_date", { ascending: true }),
    ]);

    const queryError = timelineResult.error || evidenceResult.error || followUpResult.error;
    if (queryError) {
      printWindow.close();
      setError(`Could not prepare the case summary: ${queryError.message}`);
      return;
    }

    const timelineRows = (timelineResult.data ?? []).map((item) => `
      <tr><td>${escapeHtml(new Date(item.recorded_at).toLocaleString("en-GB"))}</td><td>${escapeHtml(item.update_type)}</td><td>${escapeHtml(item.description)}</td></tr>`).join("");
    const evidenceRows = (evidenceResult.data ?? []).map((item) => `
      <tr><td>${escapeHtml(item.file_name)}</td><td>${escapeHtml(item.file_type ?? "Unknown")}</td><td>${escapeHtml(formatFileSize(item.file_size))}</td><td>${escapeHtml(formatDate(item.created_at.slice(0, 10)))}</td></tr>`).join("");
    const followUpRows = (followUpResult.data ?? []).map((item) => `
      <tr><td>${escapeHtml(formatDate(item.due_date))}</td><td>${escapeHtml(item.note ?? "—")}</td><td>${item.is_completed ? "Completed" : "Open"}</td></tr>`).join("");

    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(complaint.title)} - CivicTrack Case Summary</title>
      <style>
        *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;margin:34px;font-size:12px;line-height:1.5}h1{font-size:24px;margin:0}h2{font-size:15px;margin:26px 0 8px;border-bottom:1px solid #d9e0ea;padding-bottom:6px}.muted{color:#64748b}.brand{color:#2563eb;font-weight:700;letter-spacing:2px;font-size:11px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}.field{padding:10px;background:#f4f7fb;border-radius:6px;overflow-wrap:anywhere}.field b{display:block;color:#64748b;font-size:10px;text-transform:uppercase;margin-bottom:3px}p{white-space:pre-wrap;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;margin-top:8px;table-layout:fixed}th,td{border:1px solid #dbe2ea;padding:7px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f1f5f9}footer{margin-top:30px;padding-top:10px;border-top:1px solid #dbe2ea;color:#64748b;font-size:10px}@media print{body{margin:16mm}.no-print{display:none}}
      </style></head><body>
      <div class="brand">CIVICTRACK · FROM COMPLAINT TO CLOSURE</div><h1>Case Summary</h1><p class="muted">Personal record generated ${escapeHtml(new Date().toLocaleString("en-GB"))}</p>
      <div class="meta">
        <div class="field"><b>Case title</b>${escapeHtml(complaint.title)}</div><div class="field"><b>Status (user-entered)</b>${escapeHtml(complaint.status)}</div>
        <div class="field"><b>Department</b>${escapeHtml(complaint.department)}</div><div class="field"><b>Category</b>${escapeHtml(complaint.category)}</div>
        <div class="field"><b>Reference number</b>${escapeHtml(complaint.reference)}</div><div class="field"><b>Submission date</b>${escapeHtml(formatDate(complaint.date || null))}</div>
        <div class="field"><b>Official URL</b>${escapeHtml(complaint.officialUrl || "Not provided")}</div>
      </div>
      <h2>Description</h2><p>${escapeHtml(complaint.description || "No description provided.")}</p>
      <h2>Timeline &amp; History</h2><table><thead><tr><th style="width:22%">Recorded at</th><th style="width:18%">Type</th><th>Description</th></tr></thead><tbody>${timelineRows || '<tr><td colspan="3">No timeline entries recorded.</td></tr>'}</tbody></table>
      <h2>Evidence Register</h2><table><thead><tr><th>File name</th><th>Type</th><th>Size</th><th>Uploaded</th></tr></thead><tbody>${evidenceRows || '<tr><td colspan="4">No evidence files recorded.</td></tr>'}</tbody></table>
      <h2>Follow-up Plan</h2><table><thead><tr><th>Due date</th><th>Note</th><th>Status</th></tr></thead><tbody>${followUpRows || '<tr><td colspan="3">No follow-ups recorded.</td></tr>'}</tbody></table>
      <footer>CivicTrack is a personal record-keeping workspace. Complaint statuses, timeline entries and authority communications are user-entered and are not independently verified by CivicTrack. Evidence files are listed here; their contents are not embedded in this summary.</footer>
      <p class="no-print"><button onclick="window.print()">Print / Save as PDF</button></p>
      <script>window.onload=()=>window.print();</script></body></html>`);
    printWindow.document.close();
    showNotice("Case summary is ready. Choose Save as PDF in the print dialog.");
  }

  async function loadTimeline() {
    const { data, error: timelineError } = await supabase
      .from("complaint_updates")
      .select("*")
      .order("recorded_at", { ascending: false });

    setLoaded((state) => ({ ...state, timeline: true }));

    if (timelineError) {
      setError(timelineError.message);
      return;
    }
    setTimelineItems((data ?? []) as TimelineItem[]);
  }

  async function addTimelineEntry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!timelineFormComplaintId || !timelineDescription.trim() || !timelineRecordedAt) {
      setError("Choose a complaint, event date and description.");
      return;
    }

    setSavingTimeline(true);
    setError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const user = authData.user;
    if (authError || !user) {
      setSavingTimeline(false);
      router.replace("/login");
      return;
    }

    const { data, error: insertError } = await supabase
      .from("complaint_updates")
      .insert({
        complaint_id: timelineFormComplaintId,
        user_id: user.id,
        update_type: timelineType,
        description: timelineDescription.trim(),
        recorded_at: new Date(timelineRecordedAt).toISOString(),
      })
      .select("*")
      .single();

    setSavingTimeline(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    setTimelineItems((items) => [data as TimelineItem, ...items].sort(
      (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    ));
    setTimelineDescription("");
    showNotice("Timeline entry saved.");
  }

  async function deleteTimelineEntry(item: TimelineItem) {
    if (!(await askConfirm("Delete this timeline entry?"))) return;
    const { error: deleteError } = await supabase
      .from("complaint_updates")
      .delete()
      .eq("id", item.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setTimelineItems((items) => items.filter((entry) => entry.id !== item.id));
    showNotice("Timeline entry deleted.");
  }

  async function loadEvidence() {
    const { data, error: evidenceError } = await supabase
      .from("evidence")
      .select("*")
      .order("created_at", { ascending: false });

    setLoaded((state) => ({ ...state, evidence: true }));

    if (evidenceError) {
      setError(evidenceError.message);
      return;
    }
    // Guard the vault UI against duplicate metadata rows pointing to the
    // same stored object. The storage path is unique per uploaded file.
    const uniqueByPath = new Map<string, EvidenceItem>();
    for (const row of (data ?? []) as EvidenceItem[]) {
      if (!uniqueByPath.has(row.file_path)) uniqueByPath.set(row.file_path, row);
    }
    setEvidence([...uniqueByPath.values()]);
  }

  async function uploadEvidence(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!selectedComplaintId) {
      setError("Select a complaint before uploading evidence.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, WebP and PDF files are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be 10 MB or less.");
      return;
    }

    setUploading(true);
    setError("");

    const { data: authData, error: authError } = await supabase.auth.getUser();
    const user = authData.user;
    if (authError || !user) {
      setUploading(false);
      router.replace("/login");
      return;
    }

    const safeName = file.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(-100) || "evidence";
    const filePath = `${user.id}/${selectedComplaintId}/${crypto.randomUUID()}-${safeName}`;

    const { error: storageError } = await supabase.storage
      .from("complaint-evidence")
      .upload(filePath, file, { contentType: file.type, upsert: false });

    if (storageError) {
      setUploading(false);
      setError(storageError.message);
      return;
    }

    const { error: metadataError } = await supabase.from("evidence").insert({
      complaint_id: selectedComplaintId,
      user_id: user.id,
      file_name: file.name,
      file_path: filePath,
      file_type: file.type,
      file_size: file.size,
    });

    if (metadataError) {
      await supabase.storage.from("complaint-evidence").remove([filePath]);
      setUploading(false);
      setError(`File uploaded but its record could not be saved: ${metadataError.message}`);
      return;
    }

    await loadEvidence();
    setUploading(false);
    showNotice("Evidence uploaded securely.");
  }

  async function openEvidence(item: EvidenceItem) {
    // Open a blank tab synchronously so browser popup blockers do not block it
    // after the authenticated server request completes.
    const newTab = window.open("about:blank", "_blank");
    if (!newTab) {
      setError("Allow pop-ups for CivicTrack to open evidence files.");
      return;
    }
    newTab.opener = null;

    try {
      // Only send the evidence record ID. The server verifies the signed-in
      // user and complaint ownership before generating a 60-second URL.
      const response = await fetch(`/api/evidence/${encodeURIComponent(item.id)}/signed-url`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const result = (await response.json()) as { signedUrl?: string; error?: string };

      if (!response.ok || !result.signedUrl) {
        newTab.close();
        setError(result.error ?? "Could not create a secure file link.");
        return;
      }
      newTab.location.replace(result.signedUrl);
    } catch {
      newTab.close();
      setError("Could not open the evidence file. Please try again.");
    }
  }

  async function deleteEvidence(item: EvidenceItem) {
    if (!(await askConfirm(`Delete "${item.file_name}" permanently?`))) return;

    const { error: storageError } = await supabase.storage
      .from("complaint-evidence")
      .remove([item.file_path]);

    if (storageError) {
      setError(storageError.message);
      return;
    }

    const { error: rowError } = await supabase
      .from("evidence")
      .delete()
      .eq("id", item.id);

    if (rowError) {
      setError(rowError.message);
      return;
    }

    setEvidence((items) => items.filter((entry) => entry.id !== item.id));
    showNotice("Evidence deleted.");
  }

  function selectSubmissionComplaint(id: string) {
    setSubmissionRecordId(id);
    const item = complaints.find((complaint) => complaint.id === id);
    setSubmissionRecordDate(item?.date ?? "");
    setSubmissionRecordReference(item?.reference === "Not provided" ? "" : item?.reference ?? "");
    setSubmissionRecordChannel(item?.submissionChannel ?? "");
    setSubmissionRecordStage(item?.submissionStage ?? "Draft");
  }

  async function saveSubmissionRecord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!submissionRecordId) {
      setError("Choose a complaint first.");
      return;
    }
    if (submissionRecordStage === "Submitted externally" && !submissionRecordDate) {
      setError("Enter the date you submitted the complaint through the official channel.");
      return;
    }
    setSavingSubmission(true);
    setError("");
    const { data, error: saveError } = await supabase
      .from("complaints")
      .update({
        submission_stage: submissionRecordStage,
        submission_channel: submissionRecordChannel.trim() || null,
        submission_date: submissionRecordDate || null,
        reference_number: submissionRecordReference.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", submissionRecordId)
      .select("*")
      .single();
    setSavingSubmission(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setComplaints((items) => items.map((item) => item.id === submissionRecordId ? mapComplaint(data as ComplaintRow) : item));
    showNotice("External submission details saved to your record.");
  }

  function prepareComplaintDocument(complaint: Complaint) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Allow pop-ups to prepare the complaint document.");
      return;
    }
    const generatedAt = new Date().toLocaleString("en-GB");
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Complaint Representation - ${escapeHtml(complaint.title)}</title>
      <style>
        body{font-family:Arial,sans-serif;color:#172033;margin:34px;font-size:13px;line-height:1.65}
        h1{font-size:22px;margin:8px 0 4px} .muted{color:#64748b;font-size:11px}
        .line{border-bottom:1px solid #cbd5e1;margin:18px 0}
        .field{margin:12px 0} .label{font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:bold}
        .value{white-space:pre-wrap;overflow-wrap:anywhere}
        .signature{margin-top:48px;display:grid;grid-template-columns:1fr 1fr;gap:40px}
        .signline{border-top:1px solid #64748b;padding-top:6px}
        @media print{body{margin:18mm}.no-print{display:none}}
      </style></head><body>
      <div class="muted">COMPLAINT REPRESENTATION · Prepared using CivicTrack</div>
      <h1>${escapeHtml(complaint.title)}</h1>
      <div class="muted">Prepared on ${escapeHtml(generatedAt)} · For citizen review and submission</div>
      <div class="line"></div>
      <div class="field"><div class="label">To / Department</div><div class="value">${escapeHtml(complaint.department)}</div></div>
      <div class="field"><div class="label">Subject</div><div class="value">${escapeHtml(complaint.title)}</div></div>
      <div class="field"><div class="label">Complaint details</div><div class="value">${escapeHtml(complaint.description || "Please provide the details of the issue.")}</div></div>
      <p>I request the concerned authority to kindly review this matter and take appropriate action. Please provide an acknowledgement or reference number for future correspondence.</p>
      <div class="signature"><div class="signline">Name of complainant</div><div class="signline">Date and signature</div></div>
      <p class="muted">Review and complete any missing personal details before submitting. This document is a citizen-prepared draft; CivicTrack does not submit it to the authority.</p>
      <p class="no-print"><button onclick="window.print()">Print / Save as PDF</button></p>
      <script>window.onload=()=>window.print();</script></body></html>`);
    printWindow.document.close();
  }

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profileName.trim()) {
      setError("Enter your display name.");
      return;
    }
    setSavingProfile(true);
    setError("");
    const { data, error: updateError } = await supabase.auth.updateUser({
      data: {
        full_name: profileName.trim(),
        date_format: profileDateFormat,
      },
    });
    setSavingProfile(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    const updatedName = data.user.user_metadata?.full_name || profileName.trim();
    setUserName(updatedName);
    showNotice("Profile settings saved.");
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The password confirmation does not match.");
      return;
    }
    setSavingPassword(true);
    setError("");
    const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (passwordError) {
      setError(passwordError.message);
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    showNotice("Password changed successfully.");
  }

  async function signOut() {
    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  // Read the clock only after loading, so prerendering stays deterministic (cacheComponents).
  const today = loading ? "" : new Date().toISOString().slice(0, 10);
  const dueItems = followUps.filter((item) => !item.is_completed && item.due_date <= today);
  const detail = complaints.find((c) => c.id === detailId);
  const titleOf = (id: string) => complaints.find((c) => c.id === id)?.title ?? "Complaint record";
  const unread = dueItems.length + activity.filter((item) => !item.read).length;

  function navigate(label: string) {
    setActiveNav(label);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    setDetailId("");
    if (label === "Overview") { void loadTimeline(); void loadFollowUps(); }
    if (label === "Evidence Vault") void loadEvidence();
    if (label === "Follow-up Planner") void loadFollowUps();
    if (label === "Timeline & History") void loadTimeline();
    window.scrollTo({ top: 0 });
  }

  function openDetail(id: string) {
    setDetailId(id);
    setNotificationsOpen(false);
    void loadTimeline();
    void loadEvidence();
    void loadFollowUps();
  }

  const errorBanner = error && (
    <div role="alert" className="glass enter mb-5 flex flex-wrap items-center gap-3 p-4 text-sm text-[var(--danger)]">
      <Icon name="alert" />
      <span className="min-w-0 flex-1 break-words">{error}</span>
      <button type="button" className="btn btn-sm" onClick={retry}>Reload data</button>
      <button type="button" className="btn btn-sm btn-icon" onClick={() => setError("")} aria-label="Dismiss error"><Icon name="close" size={14} /></button>
    </div>
  );

  return (
    <main className="relative min-h-screen">
      <a href="#content" className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[99]">Skip to content</a>
      <Particles />
      <div className="relative z-10 flex min-h-screen">
        <aside data-collapsed={sidebarCollapsed} data-hovered={sidebarHovered} onMouseEnter={() => setSidebarHovered(true)} onMouseLeave={() => setSidebarHovered(false)} onFocusCapture={() => setSidebarHovered(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSidebarHovered(false); }} className="sidebar">
          <div className="sidebar-brand">
            <div className="sidebar-logo-frame">
              <img src="/civictrack-logo.webp" alt="CivicTrack emblem — from complaint to closure" className="sidebar-logo" />
            </div>
            <div className="sidebar-wordmark hide-collapsed">
              <p className="sidebar-wordmark-title">CIVIC<span>TRACK</span></p>
              <p className="sidebar-wordmark-sub">From complaint to closure</p>
            </div>
          </div>

          <nav aria-label="Workspace" className="space-y-1">
            {navigation.map((item) => (
              <button type="button" key={item.label} className="nav-item" aria-current={activeNav === item.label ? "page" : undefined} aria-label={item.label} title={sidebarCollapsed ? item.label : undefined} onClick={() => navigate(item.label)}>
                <Icon name={item.icon} />
                <span className="hide-collapsed">{item.label}</span>
                {item.label === "My Complaints" && <span className="hide-collapsed ml-auto rounded-full bg-white/10 px-2 text-xs tabular-nums">{counts.total}</span>}
              </button>
            ))}
          </nav>

          <div className="stack-collapsed mt-auto flex items-center gap-3 border-t border-white/10 pt-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 font-semibold">{userName.charAt(0).toUpperCase()}</div>
            <div className="hide-collapsed min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{userName}</p>
              <p className="truncate text-xs text-[var(--faint)]">{userEmail}</p>
            </div>
            <button type="button" className="btn btn-sm btn-icon" onClick={signOut} aria-label="Sign out" title="Sign out"><Icon name="signout" /></button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="topbar">
            <button type="button" className="btn btn-icon lg:!hidden" onClick={() => { setMobileNavOpen((open) => !open); setNotificationsOpen(false); }} aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileNavOpen}>
              <Icon name={mobileNavOpen ? "close" : "menu"} />
            </button>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold md:flex-none">{activeNav}</p>
            <form role="search" className="search ml-auto hidden w-full max-w-sm md:block" onSubmit={(e) => { e.preventDefault(); navigate("My Complaints"); }}>
              <Icon name="search" />
              <input type="search" className="field" aria-label="Search all complaints" placeholder="Search complaints" value={search} onChange={(e) => { setSearch(e.target.value); if (e.target.value && activeNav !== "My Complaints") setActiveNav("My Complaints"); }} />
            </form>
            <button type="button" className="btn btn-icon relative ml-auto md:ml-0" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((open) => !open); setMobileNavOpen(false); setActivity((list) => list.map((item) => ({ ...item, read: true }))); }}>
              <Icon name="bell" />
              {unread > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-[var(--ice)] px-1 text-[10px] font-bold leading-5 text-[#06192a]">{unread}</span>}
            </button>
          </header>

          {notificationsOpen && (
            <section className="glass enter fixed right-3 top-[76px] z-50 max-h-[70dvh] w-[min(360px,calc(100vw-24px))] overflow-y-auto !bg-[var(--glass-strong)] p-4" aria-label="Notification centre">
              <div className="flex items-center justify-between">
                <h2 className="panel-title">Notifications</h2>
                <button type="button" className="btn btn-sm btn-icon" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications"><Icon name="close" size={14} /></button>
              </div>
              {dueItems.map((item) => (
                <button type="button" key={item.id} onClick={() => navigate("Follow-up Planner")} className="mt-2 flex w-full gap-3 rounded-xl border border-white/10 p-3 text-left hover:bg-white/[0.06]">
                  <Icon name="alert" className="text-[var(--progress)]" />
                  <span className="min-w-0"><span className="block text-sm">{item.due_date < today ? "Follow-up overdue" : "Follow-up due today"}</span><span className="meta block truncate">{titleOf(item.complaint_id)}</span></span>
                </button>
              ))}
              {activity.map((item) => (
                <p key={item.id} className="mt-2 flex gap-3 rounded-xl border border-white/10 p-3 text-sm">
                  <Icon name="check" className="text-[var(--resolved)]" />
                  <span className="min-w-0">{item.message}<span className="fine block">{item.time}</span></span>
                </p>
              ))}
              {dueItems.length === 0 && activity.length === 0 && <p className="meta mt-3">You’re all caught up.</p>}
            </section>
          )}

          {mobileNavOpen && (
            <>
              <button type="button" aria-label="Close navigation overlay" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 top-[68px] z-40 bg-black/60 lg:hidden" />
              <nav aria-label="All sections" className="glass menu-sheet enter lg:hidden">
                <div className="sidebar-logo-frame">
                  <img src="/civictrack-logo.webp" alt="CivicTrack emblem — from complaint to closure" className="sidebar-logo" />
                </div>
                <div className="sidebar-wordmark">
                  <p className="sidebar-wordmark-title">CIVIC<span>TRACK</span></p>
                  <p className="sidebar-wordmark-sub">From complaint to closure</p>
                </div>
                <div className="grid gap-1 sm:grid-cols-2">
                  {navigation.map((item) => (
                    <button key={item.label} type="button" className="nav-item" aria-current={activeNav === item.label ? "page" : undefined} onClick={() => navigate(item.label)}>
                      <Icon name={item.icon} />{item.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/10 px-2 pt-3">
                  <div className="min-w-0"><p className="truncate text-xs font-semibold">{userName}</p><p className="fine truncate">{userEmail}</p></div>
                  <button type="button" onClick={() => void signOut()} className="btn btn-sm btn-danger">Sign out</button>
                </div>
              </nav>
            </>
          )}

          <div id="content" className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-8">
            {errorBanner}

            {loading ? (
              <div className="space-y-5">
                <Skeleton rows={1} height={220} />
                <div className="grid gap-4 sm:grid-cols-2"><Skeleton rows={2} height={96} /><Skeleton rows={2} height={96} /></div>
                <p className="meta text-center">Loading your private workspace...</p>
              </div>
            ) : activeNav === "Overview" ? (
              <Overview userName={userName} complaints={complaints} timelineItems={timelineItems} timelineReady={loaded.timeline} dueCount={dueItems.length} onRecord={() => setShowForm(true)} onOpen={openDetail} onNavigate={navigate} onFilterStatus={(status) => { setFilter(status); setSearch(""); navigate("My Complaints"); }} />
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{activeNav}</h1>
                  <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary max-sm:!hidden"><Icon name="plus" />Record a complaint</button>
                </div>

                {activeNav === "My Complaints" ? (
                  <Complaints complaints={complaints} visible={filteredComplaints} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} onOpen={openDetail} onStatus={updateStatus} onRecord={() => setShowForm(true)} />
                ) : activeNav === "Evidence Vault" ? (
                  <EvidenceVault complaints={complaints} evidence={evidence} ready={loaded.evidence} previews={previews} selectedComplaintId={selectedComplaintId} setSelectedComplaintId={setSelectedComplaintId} uploading={uploading} onUpload={uploadEvidence} onOpen={openEvidence} onDelete={deleteEvidence} onRefresh={loadEvidence} />
                ) : activeNav === "Follow-up Planner" ? (
                  <Planner complaints={complaints} followUps={followUps} ready={loaded.followUps} filter={followUpFilter} setFilter={setFollowUpFilter} editingId={editingFollowUpId} complaintId={followUpComplaintId} setComplaintId={setFollowUpComplaintId} dueDate={followUpDueDate} setDueDate={setFollowUpDueDate} note={followUpNote} setNote={setFollowUpNote} saving={savingFollowUp} onSubmit={addFollowUp}
                    onEdit={(item) => { setEditingFollowUpId(item.id); setFollowUpComplaintId(item.complaint_id); setFollowUpDueDate(item.due_date); setFollowUpNote(item.note ?? ""); }}
                    onCancelEdit={() => { setEditingFollowUpId(null); setFollowUpNote(""); setFollowUpDueDate(""); }}
                    onToggle={(item) => void toggleFollowUp(item)} onDelete={(item) => void deleteFollowUp(item)} onRefresh={loadFollowUps} />
                ) : activeNav === "Timeline & History" ? (
                  <Timeline complaints={complaints} items={timelineItems} ready={loaded.timeline} filterId={timelineComplaintId} setFilterId={setTimelineComplaintId} formComplaintId={timelineFormComplaintId} setFormComplaintId={setTimelineFormComplaintId} type={timelineType} setType={setTimelineType} description={timelineDescription} setDescription={setTimelineDescription} recordedAt={timelineRecordedAt} setRecordedAt={setTimelineRecordedAt} saving={savingTimeline} onSubmit={addTimelineEntry} onDelete={(item) => void deleteTimelineEntry(item)} onRefresh={() => void loadTimeline()} />
                ) : activeNav === "Submission Guide" ? (
                  <Guide complaints={complaints} onPrepare={prepareComplaintDocument} recordId={submissionRecordId} onSelect={selectSubmissionComplaint} stage={submissionRecordStage} setStage={setSubmissionRecordStage} date={submissionRecordDate} setDate={setSubmissionRecordDate} reference={submissionRecordReference} setReference={setSubmissionRecordReference} channel={submissionRecordChannel} setChannel={setSubmissionRecordChannel} saving={savingSubmission} onSave={saveSubmissionRecord} />
                ) : activeNav === "Profile & Settings" ? (
                  <Profile userName={userName} userEmail={userEmail} profileName={profileName} setProfileName={setProfileName} dateFormat={profileDateFormat} setDateFormat={setProfileDateFormat} savingProfile={savingProfile} onSaveProfile={saveProfile} newPassword={newPassword} setNewPassword={setNewPassword} confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} savingPassword={savingPassword} onChangePassword={changePassword} onSignOut={() => void signOut()} />
                ) : (
                  <Reports complaints={complaints} onExportCSV={exportComplaintsCSV} onExportPDF={(item) => void exportComplaintPDF(item)} />
                )}
              </>
            )}
          </div>

          <footer className="mx-auto w-full max-w-[1600px] px-4 pb-40 pt-4 md:px-8 lg:pb-20">
            <div className="flex flex-col gap-3 border-t border-white/10 pt-5 md:flex-row md:items-center md:justify-between">
              <p className="meta"><strong className="tracking-[0.13em] text-[var(--white)]">CIVICTRACK</strong> · From complaint to closure · v0.1.0</p>
              <nav aria-label="Footer" className="flex flex-wrap gap-4">
                {["Overview", "Submission Guide", "Reports & Export", "Profile & Settings"].map((label) => (
                  <button type="button" key={label} className="link !font-medium" onClick={() => navigate(label)}>{label}</button>
                ))}
              </nav>
            </div>
            <p className="fine mt-3">Complaint statuses are manually recorded and are not independently verified by government authorities.</p>
          </footer>
        </div>
      </div>

      <nav aria-label="Quick navigation" className="glass bottom-nav lg:!hidden">
        {([["Overview", "Home", "overview"], ["My Complaints", "Cases", "complaint"]] as const).map(([label, short, icon]) => (
          <button type="button" key={label} aria-current={activeNav === label ? "page" : undefined} onClick={() => navigate(label)}><Icon name={icon} size={20} />{short}</button>
        ))}
        <button type="button" className="add" onClick={() => setShowForm(true)} aria-label="Record a complaint"><Icon name="plus" size={20} />Record</button>
        <button type="button" aria-current={activeNav === "Follow-up Planner" ? "page" : undefined} onClick={() => navigate("Follow-up Planner")}><Icon name="planner" size={20} />Planner</button>
        <button type="button" aria-expanded={mobileNavOpen} onClick={() => { setMobileNavOpen((open) => !open); setNotificationsOpen(false); }}><Icon name="menu" size={20} />More</button>
      </nav>

      <TeamCodex />

      {detail && (
        <ComplaintDetail complaint={detail} timeline={timelineItems.filter((item) => item.complaint_id === detail.id)} timelineReady={loaded.timeline} evidence={evidence.filter((item) => item.complaint_id === detail.id)} evidenceReady={loaded.evidence} followUps={followUps.filter((item) => item.complaint_id === detail.id)} error={error} onClose={() => setDetailId("")} onStatus={updateStatus} onOpenEvidence={openEvidence} onExport={(item) => void exportComplaintPDF(item)} onPrepare={prepareComplaintDocument}
          onGo={(label) => {
            if (label === "Evidence Vault") setSelectedComplaintId(detail.id);
            if (label === "Follow-up Planner") setFollowUpComplaintId(detail.id);
            if (label === "Timeline & History") { setTimelineFormComplaintId(detail.id); setTimelineComplaintId(detail.id); }
            navigate(label);
          }} />
      )}

      <div className="toast-region" role="status" aria-live="polite">
        {notice && <div className="glass toast"><Icon name="check" className="text-[var(--resolved)]" />{notice}</div>}
      </div>

      {showForm && (
        <Modal label="Record a complaint" onClose={() => setShowForm(false)}>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Record a complaint</h2>
              <p className="panel-sub">Enter details to organize your personal record.</p>
            </div>
            <button type="button" onClick={() => setShowForm(false)} className="btn btn-sm btn-icon" aria-label="Close form"><Icon name="close" size={14} /></button>
          </div>
          {error && <p role="alert" className="mb-4 text-sm text-[var(--danger)]">{error}</p>}
          <form onSubmit={addComplaint} className="space-y-4">
            <FormField label="Complaint title">
              <input required maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Damaged road near my area" className="field" />
            </FormField>
            <FormField label="Description (optional)">
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={3000} placeholder="Describe the issue" className="field resize-y" />
            </FormField>
            <FormField label="Department / authority">
              <input required maxLength={150} value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. Municipal Corporation" className="field" />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Category">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                  <option>Other</option><option>Roads</option><option>Water Supply</option><option>Sanitation</option><option>Infrastructure</option><option>Electricity</option><option>Public Safety</option>
                </select>
              </FormField>
              <FormField label="Reference number (if already submitted)">
                <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} className="field" />
              </FormField>
              <FormField label="Submission date (if already submitted)">
                <input type="date" value={submissionDate} onChange={(e) => setSubmissionDate(e.target.value)} className="field" />
              </FormField>
              <FormField label="Official channel URL (optional)">
                <input type="url" value={officialUrl} onChange={(e) => setOfficialUrl(e.target.value)} placeholder="https://..." className="field" />
              </FormField>
            </div>
            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setShowForm(false)} className="btn">Cancel</button>
              <button type="submit" disabled={saving} className="btn btn-primary">{saving ? "Saving..." : "Save complaint"}</button>
            </div>
          </form>
        </Modal>
      )}

      {confirmRequest && (
        <Modal label="Confirm deletion" onClose={() => answerConfirm(false)}>
          <h2 className="text-lg font-semibold">{confirmRequest.message}</h2>
          <p className="panel-sub">This cannot be undone.</p>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" className="btn" onClick={() => answerConfirm(false)}>Cancel</button>
<button type="button" className="btn btn-primary" onClick={() => answerConfirm(true)}>Delete</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
