export type ComplaintStatus = "Draft" | "Submitted" | "In Progress" | "Resolved";

export type Complaint = {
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

export type FollowUpItem = {
  id: string;
  complaint_id: string;
  due_date: string;
  note: string | null;
  is_completed: boolean;
  created_at: string;
};

export type TimelineItem = {
  id: string;
  complaint_id: string;
  update_type: string;
  description: string;
  recorded_at: string;
  created_at?: string;
};

export type EvidenceItem = {
  id: string;
  complaint_id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  file_size: number | null;
  created_at: string;
};
