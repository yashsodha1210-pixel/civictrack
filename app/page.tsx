"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ComplaintStatus = "Draft" | "Submitted" | "In Progress" | "Resolved";

type Complaint = {
  id: string;
  title: string;
  description: string;
  department: string;
  category: string;
  reference: string;
  officialUrl: string;
  status: ComplaintStatus;
  date: string;
  followUp: string;
  submissionStage: string;
  submissionChannel: string;
};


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

type FollowUpItem = {
  id: string;
  complaint_id: string;
  due_date: string;
  note: string | null;
  is_completed: boolean;
  created_at: string;
};

type TimelineItem = {
  id: string;
  complaint_id: string;
  update_type: string;
  description: string;
  recorded_at: string;
  created_at?: string;
};

type EvidenceItem = {
  id: string;
  complaint_id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  file_size: number | null;
  created_at: string;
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

function formatFileSize(bytes: number | null) {
  if (!bytes) return "—";
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const navigation = [
  { label: "Overview", icon: "◫" },
  { label: "My Complaints", icon: "▤" },
  { label: "Evidence Vault", icon: "▧" },
  { label: "Follow-up Planner", icon: "◷" },
  { label: "Timeline & History", icon: "↗" },
  { label: "Reports & Export", icon: "▥" },
  { label: "Submission Guide", icon: "↗" },
  { label: "Profile & Settings", icon: "⚙" },
];

const statuses: ComplaintStatus[] = [
  "Draft",
  "Submitted",
  "In Progress",
  "Resolved",
];

function formatDate(value: string | null) {
  if (!value) return "Not provided";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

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
  const supabase = createClient();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [activeNav, setActiveNav] = useState("Overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  };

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
  }, 0);

  return () => window.clearTimeout(timer);
}, [loadComplaints]);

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
    if (!window.confirm("Delete this follow-up permanently?")) return;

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

  function exportComplaintsCSV() {
    const headers = ["Title", "Description", "Department", "Category", "Reference Number", "Status", "Submission Date", "Official URL"];
    const rows = complaints.map((item) => [item.title, item.description, item.department, item.category, item.reference, item.status, item.date, item.officialUrl]);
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
    if (!window.confirm("Delete this timeline entry?")) return;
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

    if (evidenceError) {
      setError(evidenceError.message);
      return;
    }
    setEvidence((data ?? []) as EvidenceItem[]);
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
    const { data, error: signedError } = await supabase.storage
      .from("complaint-evidence")
      .createSignedUrl(item.file_path, 60);

    if (signedError || !data?.signedUrl) {
      setError(signedError?.message ?? "Could not create a secure file link.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteEvidence(item: EvidenceItem) {
    if (!window.confirm(`Delete "${item.file_name}" permanently?`)) return;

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

  return (
    <main className="min-h-screen bg-[#080d18] text-slate-100">
      <div className="flex min-h-screen">
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0c1322] px-5 py-7 lg:flex">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500 text-xl font-black text-white shadow-lg shadow-blue-500/25">
              C
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-[0.13em]">
                CIVICTRACK
              </h1>
              <p className="text-[10px] tracking-[0.18em] text-slate-500">
                FROM COMPLAINT TO CLOSURE
              </p>
            </div>
          </div>

          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  setActiveNav(item.label);
                  if (item.label === "Evidence Vault") void loadEvidence();
                  if (item.label === "Follow-up Planner") void loadFollowUps();
                  if (item.label === "Timeline & History") void loadTimeline();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                  activeNav === item.label
                    ? "bg-blue-500/15 font-semibold text-blue-400"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <span className="w-5 text-center text-lg">{item.icon}</span>
                {item.label}
                {item.label === "My Complaints" && (
                  <span className="ml-auto rounded-md bg-white/[0.07] px-2 py-0.5 text-xs">
                    {counts.total}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-blue-400/15 bg-blue-500/[0.07] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-lg text-blue-400">
              ✦
            </div>
            <p className="text-sm font-semibold">Stay informed</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Keep your evidence and follow-ups organized in one place.
            </p>
          </div>

          <div className="mt-6 flex items-center gap-3 border-t border-white/[0.07] pt-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 font-semibold">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{userName}</p>
              <p className="truncate text-xs text-slate-500">{userEmail}</p>
            </div>
            <button
              onClick={signOut}
              title="Sign out"
              className="rounded-lg px-2 py-2 text-xs text-slate-400 hover:bg-white/5 hover:text-white"
            >
              ↗
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex min-h-[68px] items-center justify-between gap-3 border-b border-white/[0.07] bg-[#080d18]/95 px-4 py-3 backdrop-blur-xl sm:px-5 md:h-[76px] md:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setMobileNavOpen((open) => !open)} aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileNavOpen} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-lg text-slate-200 lg:hidden">
                {mobileNavOpen ? "✕" : "☰"}
              </button>
              <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Workspace / {activeNav}
              </p>
              <h2 className="mt-1 truncate text-sm font-semibold md:text-base">
                {activeNav}
              </h2>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-1.5 text-[10px] font-semibold tracking-wide text-emerald-300 sm:inline-flex">
                PRIVATE WORKSPACE
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/20 text-sm font-bold text-blue-300">
                {userName.charAt(0).toUpperCase()}
              </div>
            </div>
          </header>

          {mobileNavOpen && (
            <>
              <button type="button" aria-label="Close navigation overlay" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-20 bg-black/60 lg:hidden" />
              <nav aria-label="Mobile workspace navigation" className="fixed left-0 right-0 top-[68px] z-30 grid max-h-[calc(100vh-68px)] grid-cols-2 gap-2 overflow-y-auto border-b border-white/10 bg-[#0c1322] p-3 shadow-2xl sm:grid-cols-3 lg:hidden">
                {navigation.map((item) => (
                  <button key={item.label} type="button" onClick={() => {
                    setActiveNav(item.label);
                    setMobileNavOpen(false);
                    if (item.label === "Evidence Vault") void loadEvidence();
                    if (item.label === "Follow-up Planner") void loadFollowUps();
                    if (item.label === "Timeline & History") void loadTimeline();
                  }} className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-3 text-left text-xs font-medium ${activeNav === item.label ? "bg-blue-500/15 text-blue-300" : "text-slate-300 hover:bg-white/[0.05]"}`}>
                    <span className="w-5 shrink-0 text-center text-base">{item.icon}</span>
                    <span className="min-w-0">{item.label}</span>
                    {item.label === "My Complaints" && <span className="ml-auto rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px]">{counts.total}</span>}
                  </button>
                ))}
                <div className="col-span-2 flex items-center justify-between border-t border-white/[0.07] px-2 pt-3 sm:col-span-3">
                  <div className="min-w-0"><p className="truncate text-xs font-semibold">{userName}</p><p className="truncate text-[10px] text-slate-500">{userEmail}</p></div>
                  <button type="button" onClick={() => void signOut()} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300">Sign out</button>
                </div>
              </nav>
            </>
          )}

          <div className="mx-auto max-w-[1500px] min-w-0 p-4 sm:p-5 md:p-9">
            {error && (
              <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
                {error}
                <button
                  onClick={() => setError("")}
                  className="float-right ml-3"
                  aria-label="Dismiss error"
                >
                  ✕
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex min-h-[400px] items-center justify-center">
                <div className="text-center">
                  <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-blue-400/20 border-t-blue-400" />
                  <p className="text-sm text-slate-400">
                    Loading your private workspace...
                  </p>
                </div>
              </div>
            ) : activeNav === "Overview" ? (
              <>
                <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                  <div>
                    <p className="mb-2 text-sm text-blue-400">
                      YOUR PERSONAL GRIEVANCE WORKSPACE
                    </p>
                    <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                      Welcome, {userName}
                      <span className="text-blue-400">.</span>
                    </h1>
                    <p className="mt-2 text-sm text-slate-400">
                      Keep track of every complaint, response and next step.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowForm(true)}
                    className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400"
                  >
                    + Record a complaint
                  </button>
                </div>

                <div className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {[
                    {
                      label: "Total complaints",
                      value: counts.total,
                      icon: "▤",
                      color: "text-blue-400",
                      note: "All recorded cases",
                    },
                    {
                      label: "Open cases",
                      value: counts.open,
                      icon: "◷",
                      color: "text-amber-400",
                      note: "Awaiting closure",
                    },
                    {
                      label: "In progress",
                      value: counts.progress,
                      icon: "↗",
                      color: "text-violet-400",
                      note: "Currently being tracked",
                    },
                    {
                      label: "Resolved",
                      value: counts.resolved,
                      icon: "✓",
                      color: "text-emerald-400",
                      note: "Marked resolved by you",
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-4 md:p-5"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-400">{stat.label}</p>
                        <span className={`text-xl ${stat.color}`}>
                          {stat.icon}
                        </span>
                      </div>
                      <p className="mt-4 text-3xl font-bold tabular-nums">
                        {stat.value.toString().padStart(2, "0")}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {stat.note}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mb-7 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
                  <div className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5 md:p-6">
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">Complaint overview</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Your recorded case distribution
                        </p>
                      </div>
                      <span className="rounded-lg bg-white/[0.05] px-3 py-1.5 text-xs text-slate-400">
                        All time
                      </span>
                    </div>

                    <div className="space-y-5">
                      {[
                        {
                          label: "Draft / Submitted",
                          value: complaints.filter(
                            (c) =>
                              c.status === "Draft" ||
                              c.status === "Submitted"
                          ).length,
                          color: "bg-blue-400",
                        },
                        {
                          label: "In Progress",
                          value: counts.progress,
                          color: "bg-violet-400",
                        },
                        {
                          label: "Resolved",
                          value: counts.resolved,
                          color: "bg-emerald-400",
                        },
                      ].map((item) => (
                        <div key={item.label}>
                          <div className="mb-2 flex justify-between text-xs">
                            <span className="text-slate-300">
                              {item.label}
                            </span>
                            <span className="text-slate-400">
                              {item.value}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                            <div
                              className={`h-full rounded-full ${item.color}`}
                              style={{
                                width: `${
                                  counts.total
                                    ? (item.value / counts.total) * 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="mt-5 text-[10px] text-slate-600">
                      Counts are calculated from your saved database records.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[0.13] to-[#101a2b] p-5 md:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-semibold">Next steps</h3>
                      <span className="text-xl text-blue-400">✦</span>
                    </div>
                    <p className="text-sm leading-6 text-slate-300">
                      A clear follow-up plan helps you stay organized.
                    </p>
                    <div className="mt-5 space-y-3">
                      {complaints
                        .filter((c) => c.status !== "Resolved")
                        .slice(0, 3)
                        .map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-white/[0.07] bg-black/15 p-3"
                          >
                            <p className="text-xs font-medium">{c.title}</p>
                            <p className="mt-1 text-[11px] text-blue-300">
                              {c.reference}
                            </p>
                          </div>
                        ))}
                      {complaints.filter((c) => c.status !== "Resolved")
                        .length === 0 && (
                        <p className="text-xs text-slate-500">
                          No open cases. Your workspace is clear.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.07] bg-[#101a2b]">
                  <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] p-5 md:flex-row md:items-center md:px-6">
                    <div>
                      <h3 className="font-semibold">Recent complaints</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Your saved grievance records
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveNav("My Complaints")}
                      className="text-left text-xs font-semibold text-blue-400 hover:text-blue-300"
                    >
                      View all complaints →
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead className="bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-6 py-4 font-medium">Complaint</th>
                          <th className="px-4 py-4 font-medium">Reference</th>
                          <th className="px-4 py-4 font-medium">Date</th>
                          <th className="px-4 py-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {complaints.slice(0, 5).map((c) => (
                          <tr
                            key={c.id}
                            className="border-t border-white/[0.05] hover:bg-white/[0.02]"
                          >
                            <td className="px-6 py-4">
                              <p className="font-medium text-slate-200">
                                {c.title}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {c.department}
                              </p>
                            </td>
                            <td className="px-4 py-4 text-xs text-slate-400">
                              {c.reference}
                            </td>
                            <td className="px-4 py-4 text-xs text-slate-400">
                              {formatDate(c.date)}
                            </td>
                            <td className="px-4 py-4">
                              <Status status={c.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {complaints.length === 0 && (
                      <div className="p-10 text-center">
                        <p className="font-medium text-slate-300">
                          Your workspace is ready.
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                          Record your first complaint to get started.
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="border-t border-white/[0.05] px-6 py-3 text-[10px] text-slate-600">
                    Records and statuses are user-entered. CivicTrack does not
                    independently verify government complaint status.
                  </p>
                </div>
              </>
            ) : (
              <div>
                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="mb-2 text-xs font-semibold tracking-wider text-blue-400">
                      CIVICTRACK WORKSPACE
                    </p>
                    <h1 className="text-3xl font-bold">{activeNav}</h1>
                    <p className="mt-2 text-sm text-slate-400">
                      Manage and organize your personal grievance records.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowForm(true)}
                    className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400"
                  >
                    + Record a complaint
                  </button>
                </div>

                {activeNav === "My Complaints" ? (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#101a2b]">
                    <div className="flex flex-col gap-3 border-b border-white/[0.07] p-5 md:flex-row">
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search title, department or reference..."
                        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm outline-none focus:border-blue-400"
                      />
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-slate-300 outline-none"
                      >
                        <option>All</option>
                        {statuses.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </div>

                    <div className="divide-y divide-white/[0.06]">
                      {filteredComplaints.map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold">{c.title}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {c.department} · {c.category}
                            </p>
                            <p className="mt-2 text-xs text-slate-400">
                              Ref: {c.reference} · Recorded {formatDate(c.date)}
                            </p>
                            {c.description && (
                              <p className="mt-2 text-xs text-slate-500">
                                {c.description}
                              </p>
                            )}
                            {c.officialUrl && (
                              <a
                                href={c.officialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-block text-xs text-blue-400 hover:text-blue-300"
                              >
                                Open official link ↗
                              </a>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <Status status={c.status} />
                            <select
                              value={c.status}
                              onChange={(e) =>
                                updateStatus(
                                  c.id,
                                  e.target.value as ComplaintStatus
                                )
                              }
                              className="rounded-lg border border-white/10 bg-[#0b1220] px-3 py-2 text-xs outline-none"
                              aria-label={`Update status for ${c.title}`}
                            >
                              {statuses.map((status) => (
                                <option key={status}>{status}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}

                      {filteredComplaints.length === 0 && (
                        <p className="p-8 text-center text-sm text-slate-500">
                          No matching complaints found.
                        </p>
                      )}
                    </div>
                  </div>
                ) : activeNav === "Evidence Vault" ? (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[0.10] to-[#101a2b] p-5 md:p-6">
                      <h3 className="text-lg font-semibold">Secure evidence storage</h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Keep photos and documents attached to your complaint records. Files remain private and are opened through temporary secure links.
                      </p>
                      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]">
                        <select
                          value={selectedComplaintId}
                          onChange={(e) => setSelectedComplaintId(e.target.value)}
                          className="form-input"
                        >
                          <option value="">Select a complaint</option>
                          {complaints.map((c) => (
                            <option key={c.id} value={c.id}>{c.title}</option>
                          ))}
                        </select>
                        <label className={`inline-flex cursor-pointer items-center justify-center rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                          {uploading ? "Uploading..." : "＋ Upload evidence"}
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                            className="sr-only"
                            disabled={uploading || complaints.length === 0}
                            onChange={uploadEvidence}
                          />
                        </label>
                      </div>
                      <p className="mt-3 text-[11px] text-slate-500">Accepted: JPG, PNG, WebP, PDF · Maximum 10 MB per file.</p>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101a2b]">
                      <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
                        <div>
                          <h3 className="font-semibold">Your evidence files</h3>
                          <p className="mt-1 text-xs text-slate-500">{evidence.length} file(s) stored privately</p>
                        </div>
                        <button onClick={loadEvidence} className="text-xs font-semibold text-blue-400 hover:text-blue-300">Refresh</button>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {evidence.map((item) => {
                          const complaint = complaints.find((c) => c.id === item.complaint_id);
                          return (
                            <div key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-lg text-blue-300">
                                  {item.file_type === "application/pdf" ? "PDF" : "▧"}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium">{item.file_name}</p>
                                  <p className="mt-1 truncate text-xs text-slate-500">{complaint?.title ?? "Complaint"} · {formatFileSize(item.file_size)} · {formatDate(item.created_at?.slice(0, 10) ?? null)}</p>
                                </div>
                              </div>
                              <div className="flex shrink-0 gap-2">
                                <button onClick={() => openEvidence(item)} className="rounded-lg border border-blue-400/20 px-3 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-400/10">Open / Download</button>
                                <button onClick={() => deleteEvidence(item)} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-400/10">Delete</button>
                              </div>
                            </div>
                          );
                        })}
                        {evidence.length === 0 && (
                          <div className="p-10 text-center">
                            <p className="font-medium text-slate-300">No evidence uploaded yet</p>
                            <p className="mt-2 text-sm text-slate-500">Select a complaint and upload a supporting photo or document.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : activeNav === "Follow-up Planner" ? (
                  <div className="space-y-5">
                    <div className="grid gap-3 sm:grid-cols-3">
                      {[
                        { label: "Active", value: followUps.filter((item) => !item.is_completed).length, tone: "text-blue-300" },
                        { label: "Overdue", value: followUps.filter((item) => !item.is_completed && item.due_date < new Date().toISOString().slice(0, 10)).length, tone: "text-red-300" },
                        { label: "Completed", value: followUps.filter((item) => item.is_completed).length, tone: "text-emerald-300" },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5">
                          <p className="text-xs text-slate-400">{stat.label} follow-ups</p>
                          <p className={`mt-3 text-3xl font-bold ${stat.tone}`}>{stat.value.toString().padStart(2, "0")}</p>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={addFollowUp} className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[0.10] to-[#101a2b] p-5 md:p-6">
                      <div className="mb-5">
                        <h3 className="text-lg font-semibold">{editingFollowUpId ? "Edit follow-up" : "Schedule a follow-up"}</h3>
                        <p className="mt-1 text-sm text-slate-400">Set a personal reminder date for a complaint you are tracking.</p>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <select required value={followUpComplaintId} onChange={(e) => setFollowUpComplaintId(e.target.value)} className="form-input">
                          <option value="">Choose a complaint</option>
                          {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                        </select>
                        <input required type="date" min={new Date().toISOString().slice(0, 10)} value={followUpDueDate} onChange={(e) => setFollowUpDueDate(e.target.value)} className="form-input" aria-label="Follow-up due date" />
                        <textarea value={followUpNote} onChange={(e) => setFollowUpNote(e.target.value)} rows={2} maxLength={1000} placeholder="Add a note (e.g. Call the department or check for a reply)..." className="form-input resize-y md:col-span-2" />
                      </div>
                      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-[11px] text-slate-500">These are in-app tracking reminders. No email or push notification is sent.</p>
                        <div className="flex gap-2">
                          {editingFollowUpId && <button type="button" onClick={() => { setEditingFollowUpId(null); setFollowUpNote(""); setFollowUpDueDate(""); }} className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300 hover:bg-white/5">Cancel edit</button>}
                          <button type="submit" disabled={savingFollowUp || complaints.length === 0} className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50">
                            {savingFollowUp ? "Saving..." : editingFollowUpId ? "Save changes" : "+ Add follow-up"}
                          </button>
                        </div>
                      </div>
                      {complaints.length === 0 && <p className="mt-3 text-xs text-amber-300">Record a complaint before scheduling a follow-up.</p>}
                    </form>

                    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101a2b]">
                      <div className="flex flex-col gap-3 border-b border-white/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-semibold">Your follow-up schedule</h3>
                          <p className="mt-1 text-xs text-slate-500">Sorted by due date · manually managed by you</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {["Active", "Overdue", "Completed", "All"].map((value) => (
                            <button key={value} type="button" onClick={() => setFollowUpFilter(value)} className={`rounded-lg px-3 py-2 text-xs font-medium ${followUpFilter === value ? "bg-blue-500/20 text-blue-300" : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08]"}`}>{value}</button>
                          ))}
                          <button type="button" onClick={loadFollowUps} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.05]">Refresh</button>
                        </div>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {followUps.filter((item) => {
                          const overdue = !item.is_completed && item.due_date < new Date().toISOString().slice(0, 10);
                          if (followUpFilter === "Active") return !item.is_completed;
                          if (followUpFilter === "Overdue") return overdue;
                          if (followUpFilter === "Completed") return item.is_completed;
                          return true;
                        }).map((item) => {
                          const linkedComplaint = complaints.find((c) => c.id === item.complaint_id);
                          const overdue = !item.is_completed && item.due_date < new Date().toISOString().slice(0, 10);
                          return (
                            <div key={item.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                              <div className="flex min-w-0 items-start gap-3">
                                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.is_completed ? "bg-emerald-400/10 text-emerald-300" : overdue ? "bg-red-400/10 text-red-300" : "bg-blue-400/10 text-blue-300"}`}>{item.is_completed ? "✓" : overdue ? "!" : "◷"}</div>
                                <div className="min-w-0">
                                  <p className={`font-semibold ${item.is_completed ? "text-slate-400 line-through" : "text-slate-100"}`}>{linkedComplaint?.title ?? "Complaint record"}</p>
                                  <p className="mt-1 text-xs text-slate-400">Due {formatDate(item.due_date)} · {linkedComplaint?.department ?? "Department not available"}</p>
                                  {item.note && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{item.note}</p>}
                                  <span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${item.is_completed ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" : overdue ? "border-red-400/20 bg-red-400/10 text-red-300" : "border-blue-400/20 bg-blue-400/10 text-blue-300"}`}>{item.is_completed ? "Completed" : overdue ? "Overdue" : "Upcoming"}</span>
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-wrap gap-2">
                                <button type="button" onClick={() => { setEditingFollowUpId(item.id); setFollowUpComplaintId(item.complaint_id); setFollowUpDueDate(item.due_date); setFollowUpNote(item.note ?? ""); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-lg border border-blue-400/20 px-3 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-400/10">Edit</button>
                                <button type="button" onClick={() => void toggleFollowUp(item)} className="rounded-lg border border-emerald-400/20 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10">{item.is_completed ? "Reopen" : "Mark complete"}</button>
                                <button type="button" onClick={() => void deleteFollowUp(item)} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-400/10">Delete</button>
                              </div>
                            </div>
                          );
                        })}
                        {followUps.filter((item) => {
                          const overdue = !item.is_completed && item.due_date < new Date().toISOString().slice(0, 10);
                          if (followUpFilter === "Active") return !item.is_completed;
                          if (followUpFilter === "Overdue") return overdue;
                          if (followUpFilter === "Completed") return item.is_completed;
                          return true;
                        }).length === 0 && (
                          <div className="p-10 text-center">
                            <p className="font-medium text-slate-300">No {followUpFilter.toLowerCase()} follow-ups</p>
                            <p className="mt-2 text-sm text-slate-500">Schedule a follow-up above to keep your next action organized.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : activeNav === "Timeline & History" ? (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[0.10] to-[#101a2b] p-5 md:p-6">
                      <h3 className="text-lg font-semibold">Record a case update</h3>
                      <p className="mt-1 text-sm text-slate-400">Add submissions, authority replies, status notes and other events to your personal case history.</p>
                      <form onSubmit={addTimelineEntry} className="mt-5 space-y-3">
                        <div className="grid gap-3 md:grid-cols-2">
                          <select required value={timelineFormComplaintId} onChange={(e) => setTimelineFormComplaintId(e.target.value)} className="form-input">
                            <option value="">Choose a complaint</option>
                            {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                          </select>
                          <select value={timelineType} onChange={(e) => setTimelineType(e.target.value)} className="form-input" aria-label="Timeline event type">
                            <option>Personal note</option>
                            <option>Submission</option>
                            <option>Authority reply</option>
                            <option>Status update</option>
                            <option>Follow-up</option>
                            <option>Resolution</option>
                          </select>
                          <input required type="datetime-local" value={timelineRecordedAt} onChange={(e) => setTimelineRecordedAt(e.target.value)} className="form-input md:col-span-2" aria-label="Event date and time" />
                          <textarea required value={timelineDescription} onChange={(e) => setTimelineDescription(e.target.value)} rows={3} maxLength={3000} placeholder="Describe what happened. For example: Received a reply stating that the issue is under review..." className="form-input resize-y md:col-span-2" />
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-[11px] text-slate-500">Entries are manually recorded by you; CivicTrack does not verify authority communications.</p>
                          <button type="submit" disabled={savingTimeline || complaints.length === 0} className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50">{savingTimeline ? "Saving..." : "+ Add timeline entry"}</button>
                        </div>
                        {complaints.length === 0 && <p className="text-xs text-amber-300">Record a complaint before adding timeline events.</p>}
                      </form>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101a2b]">
                      <div className="flex flex-col gap-3 border-b border-white/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-semibold">Case activity history</h3>
                          <p className="mt-1 text-xs text-slate-500">Newest events first · includes recorded status changes</p>
                        </div>
                        <div className="flex gap-2">
                          <select value={timelineComplaintId} onChange={(e) => setTimelineComplaintId(e.target.value)} className="form-input max-w-[230px]">
                            <option value="All">All complaints</option>
                            {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                          </select>
                          <button type="button" onClick={() => void loadTimeline()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.05]">Refresh</button>
                        </div>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {timelineItems.filter((item) => timelineComplaintId === "All" || item.complaint_id === timelineComplaintId).map((item) => {
                          const linkedComplaint = complaints.find((complaint) => complaint.id === item.complaint_id);
                          return (
                            <div key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                              <div className="flex min-w-0 gap-3">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">↗</div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-semibold text-slate-100">{item.update_type}</p>
                                    <span className="rounded-full border border-blue-400/20 bg-blue-400/10 px-2 py-0.5 text-[10px] text-blue-300">{linkedComplaint?.title ?? "Complaint record"}</span>
                                  </div>
                                  <p className="mt-1 text-xs text-slate-500">{new Date(item.recorded_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{item.description}</p>
                                </div>
                              </div>
                              <button type="button" onClick={() => void deleteTimelineEntry(item)} className="self-start rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-400/10">Delete</button>
                            </div>
                          );
                        })}
                        {timelineItems.filter((item) => timelineComplaintId === "All" || item.complaint_id === timelineComplaintId).length === 0 && (
                          <div className="p-10 text-center">
                            <p className="font-medium text-slate-300">No timeline entries yet</p>
                            <p className="mt-2 text-sm text-slate-500">Add an update above to build a chronological record of this complaint journey.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : activeNav === "Submission Guide" ? (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[0.12] to-[#101a2b] p-5 md:p-6">
                      <p className="text-xs font-semibold tracking-[0.18em] text-blue-300">CITIZEN-LED OFFICIAL SUBMISSION</p>
                      <h3 className="mt-2 text-xl font-semibold">Prepare here. Submit through the official channel.</h3>
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">CivicTrack stores your draft and prepares a printable complaint document. You must open the relevant official website or visit the authority and submit it yourself. After submitting, return here and record the date and acknowledgement/reference number.</p>
                      <div className="mt-5 grid gap-3 md:grid-cols-3">
                        <div className="rounded-xl border border-white/10 bg-black/15 p-4"><p className="text-xs font-semibold text-blue-300">01 · PREPARE</p><p className="mt-2 text-sm text-slate-300">Create your complaint record and print its document.</p></div>
                        <div className="rounded-xl border border-white/10 bg-black/15 p-4"><p className="text-xs font-semibold text-blue-300">02 · SUBMIT EXTERNALLY</p><p className="mt-2 text-sm text-slate-300">Use the official portal, email or in-person channel.</p></div>
                        <div className="rounded-xl border border-white/10 bg-black/15 p-4"><p className="text-xs font-semibold text-blue-300">03 · RECORD & TRACK</p><p className="mt-2 text-sm text-slate-300">Save your reference number and manually track replies.</p></div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5 md:p-6">
                      <h3 className="font-semibold">Prepare a complaint document</h3>
                      <p className="mt-1 text-xs text-slate-500">Choose a saved case to generate a print-ready representation. Review it and add your personal details before submission.</p>
                      <div className="mt-4 divide-y divide-white/[0.06]">
                        {complaints.map((item) => (
                          <div key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0"><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.department} · {item.submissionStage}</p></div>
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => prepareComplaintDocument(item)} className="rounded-lg bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-400">Prepare / Print PDF</button>
                              {item.officialUrl && <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-blue-400/25 px-4 py-2.5 text-xs font-semibold text-blue-300 hover:bg-blue-400/10">Open official channel ↗</a>}
                            </div>
                          </div>
                        ))}
                        {complaints.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Record a complaint first to prepare its document.</p>}
                      </div>
                    </div>

                    <form onSubmit={saveSubmissionRecord} className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5 md:p-6">
                      <h3 className="font-semibold">Record your external submission</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">Only change this after you have actually submitted the complaint outside CivicTrack. These details are not verified by CivicTrack.</p>
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <select required value={submissionRecordId} onChange={(e) => selectSubmissionComplaint(e.target.value)} className="form-input md:col-span-2">
                          <option value="">Choose a complaint</option>
                          {complaints.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                        </select>
                        <select value={submissionRecordStage} onChange={(e) => setSubmissionRecordStage(e.target.value)} className="form-input" aria-label="Submission stage">
                          <option>Draft</option><option>Prepared</option><option>Submitted externally</option><option>Acknowledged</option>
                        </select>
                        <input type="date" value={submissionRecordDate} onChange={(e) => setSubmissionRecordDate(e.target.value)} className="form-input" aria-label="External submission date" />
                        <input value={submissionRecordReference} onChange={(e) => setSubmissionRecordReference(e.target.value)} maxLength={150} placeholder="Official acknowledgement / reference number" className="form-input" />
                        <input value={submissionRecordChannel} onChange={(e) => setSubmissionRecordChannel(e.target.value)} maxLength={250} placeholder="Channel used (portal, email, office, etc.)" className="form-input" />
                      </div>
                      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-[11px] text-slate-500">Do not mark as submitted unless you have completed the external submission.</p>
                        <button type="submit" disabled={savingSubmission || !submissionRecordId} className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 disabled:opacity-50">{savingSubmission ? "Saving..." : "Save submission record"}</button>
                      </div>
                    </form>
                    <p className="rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-4 text-xs leading-5 text-amber-200/80">Important: CivicTrack is not a government portal. It does not send complaints, access government accounts, or automatically verify submission, acknowledgement or status. Official links must be checked by you. Direct government API submission may be added only if a department provides an authorized integration.</p>
                  </div>
                ) : activeNav === "Profile & Settings" ? (
                  <div className="grid gap-5 xl:grid-cols-2">
                    <section className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5 md:p-6">
                      <p className="text-xs font-semibold tracking-[0.18em] text-blue-300">PERSONAL PROFILE</p>
                      <h3 className="mt-2 text-xl font-semibold">Your account details</h3>
                      <p className="mt-1 text-sm text-slate-400">Manage the name and date format shown in your private workspace.</p>
                      <form onSubmit={saveProfile} className="mt-6 space-y-4">
                        <FormField label="Display name">
                          <input value={profileName} onChange={(e) => setProfileName(e.target.value)} maxLength={80} required className="form-input" placeholder="Your name" />
                        </FormField>
                        <FormField label="Email address">
                          <input value={userEmail} readOnly disabled className="form-input cursor-not-allowed opacity-60" />
                        </FormField>
                        <FormField label="Date format">
                            <select value={profileDateFormat} onChange={(e) => setProfileDateFormat(e.target.value)} className="form-input">
                              <option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option>
                            </select>
                        </FormField>
                        <button type="submit" disabled={savingProfile} className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 disabled:opacity-50">{savingProfile ? "Saving..." : "Save profile"}</button>
                      </form>
                    </section>
                    <div className="space-y-5">
                      <section className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5 md:p-6">
                        <p className="text-xs font-semibold tracking-[0.18em] text-blue-300">ACCOUNT SECURITY</p>
                        <h3 className="mt-2 text-xl font-semibold">Change password</h3>
                        <p className="mt-1 text-sm text-slate-400">Use at least 8 characters. Your password is handled securely by Supabase Auth.</p>
                        <form onSubmit={changePassword} className="mt-5 space-y-4">
                          <FormField label="New password">
                            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" required className="form-input" placeholder="At least 8 characters" />
                          </FormField>
                          <FormField label="Confirm new password">
                            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={8} autoComplete="new-password" required className="form-input" placeholder="Re-enter new password" />
                          </FormField>
                          <button type="submit" disabled={savingPassword} className="rounded-xl border border-blue-400/30 px-5 py-3 text-sm font-semibold text-blue-300 hover:bg-blue-400/10 disabled:opacity-50">{savingPassword ? "Updating..." : "Update password"}</button>
                        </form>
                      </section>
                      <section className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-5 md:p-6">
                        <p className="text-xs font-semibold tracking-[0.18em] text-emerald-300">PRIVATE WORKSPACE</p>
                        <h3 className="mt-2 text-lg font-semibold">Account session</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-400">Your complaint records and evidence are associated with your signed-in account and protected by Supabase access policies.</p>
                        <button type="button" onClick={() => void signOut()} className="mt-4 rounded-xl border border-red-400/25 px-5 py-3 text-sm font-semibold text-red-300 hover:bg-red-400/10">Sign out of CivicTrack</button>
                      </section>
                    </div>
                  </div>
                ) : activeNav === "Reports & Export" ? (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[0.10] to-[#101a2b] p-5 md:p-6">
                      <p className="text-xs font-semibold tracking-[0.18em] text-blue-300">PERSONAL DATA EXPORT</p>
                      <h3 className="mt-2 text-xl font-semibold">Your records, ready when you need them.</h3>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Download your complaint register as CSV, or prepare a printable case summary containing the selected complaint, its timeline, evidence register and follow-up plan.</p>
                      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                        <button type="button" onClick={exportComplaintsCSV} disabled={complaints.length === 0} className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50">↓ Export complaints CSV</button>
                        <span className="self-center text-xs text-slate-500">{complaints.length} complaint record(s) available</span>
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101a2b]">
                      <div className="border-b border-white/[0.07] p-5"><h3 className="font-semibold">Individual case summaries</h3><p className="mt-1 text-xs text-slate-500">Choose a case to open its print-ready report. In the print dialog, select “Save as PDF”.</p></div>
                      <div className="divide-y divide-white/[0.06]">
                        {complaints.map((item) => (
                          <div key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-100">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.department} · {item.category} · {item.status}</p></div>
                            <button type="button" onClick={() => void exportComplaintPDF(item)} className="shrink-0 rounded-lg border border-blue-400/25 px-4 py-2.5 text-xs font-semibold text-blue-300 hover:bg-blue-400/10">Generate PDF summary ↗</button>
                          </div>
                        ))}
                        {complaints.length === 0 && <div className="p-10 text-center text-sm text-slate-500">Create a complaint record before exporting reports.</div>}
                      </div>
                    </div>
                    <p className="text-xs leading-5 text-slate-500">Privacy: exports are generated from the records available to your signed-in account under Supabase access policies. PDF summaries list evidence filenames and metadata; they do not include the private file contents. CivicTrack does not independently verify complaint status or authority communications.</p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#101a2b] p-8">
                    <div className="mx-auto max-w-lg text-center">
                      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-2xl text-blue-400">
                        {navigation.find((n) => n.label === activeNav)?.icon}
                      </div>
                      <h3 className="text-lg font-semibold">{activeNav}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        This workspace section will be connected to your
                        complaint records in the next implementation step.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {notice && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-400/20 bg-[#10251f] px-5 py-4 text-sm text-emerald-300 shadow-2xl">
          ✓ {notice}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-[#101a2b] p-6 shadow-2xl md:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-blue-400">
                  NEW CASE RECORD
                </p>
                <h2 className="mt-2 text-xl font-bold">
                  Record a complaint
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enter details to organize your personal record.
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg px-3 py-2 text-slate-400 hover:bg-white/5"
                aria-label="Close form"
              >
                ✕
              </button>
            </div>

            <form onSubmit={addComplaint} className="space-y-4">
              <FormField label="Complaint title">
                <input
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Damaged road near my area"
                  className="form-input"
                />
              </FormField>

              <FormField label="Description (optional)">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  maxLength={3000}
                  placeholder="Describe the issue..."
                  className="form-input resize-y"
                />
              </FormField>

              <FormField label="Department / authority">
                <input
                  required
                  maxLength={150}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Municipal Corporation"
                  className="form-input"
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Category">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="form-input"
                  >
                    <option>Other</option>
                    <option>Roads</option>
                    <option>Water Supply</option>
                    <option>Sanitation</option>
                    <option>Infrastructure</option>
                    <option>Electricity</option>
                    <option>Public Safety</option>
                  </select>
                </FormField>

                <FormField label="Reference number (if already submitted externally)">
                  <input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    maxLength={100}
                    placeholder="Enter reference number"
                    className="form-input"
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="External submission date (if already submitted)">
                  <input
                    type="date"
                    value={submissionDate}
                    onChange={(e) => setSubmissionDate(e.target.value)}
                    className="form-input"
                  />
                </FormField>

                <FormField label="Official submission channel URL (optional)">
                  <input
                    type="url"
                    value={officialUrl}
                    onChange={(e) => setOfficialUrl(e.target.value)}
                    placeholder="https://..."
                    className="form-input"
                  />
                </FormField>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save complaint"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx global>{`
        html, body {
          max-width: 100%;
          overflow-x: hidden;
        }
        button, input, select, textarea {
          touch-action: manipulation;
        }
        .form-input {
          width: 100%;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 10px;
          background: #0b1220;
          padding: 12px 14px;
          color: #e2e8f0;
          font-size: 13px;
          outline: none;
        }
        .form-input:focus {
          border-color: #60a5fa;
          box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.12);
        }
        .form-input::placeholder {
          color: #64748b;
        }
      `}</style>
    </main>
  );
}

function Status({ status }: { status: ComplaintStatus }) {
  const styles: Record<ComplaintStatus, string> = {
    Draft: "bg-slate-400/10 text-slate-300 border-slate-400/20",
    Submitted: "bg-blue-400/10 text-blue-300 border-blue-400/20",
    "In Progress": "bg-violet-400/10 text-violet-300 border-violet-400/20",
    Resolved: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      {children}
    </label>
  );
}