import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Evidence not found." }, { status: 404 });
  }

  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const user = authData.user;

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be signed in to open evidence." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  // RLS and the explicit user_id filter ensure the requested metadata belongs
  // to the authenticated user. Never accept a storage path from the browser.
  const { data: evidence, error: evidenceError } = await supabase
    .from("evidence")
    .select("id, complaint_id, file_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (evidenceError || !evidence?.file_path || !evidence.complaint_id) {
    return NextResponse.json(
      { error: "Evidence not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  // Independently verify that the parent complaint is also owned by this user.
  const { data: complaint, error: complaintError } = await supabase
    .from("complaints")
    .select("id")
    .eq("id", evidence.complaint_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (complaintError || !complaint) {
    return NextResponse.json(
      { error: "Evidence not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: signed, error: signedError } = await supabase.storage
    .from("complaint-evidence")
    .createSignedUrl(evidence.file_path, 60);

  if (signedError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Could not create a secure evidence link." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { signedUrl: signed.signedUrl },
    { headers: { "Cache-Control": "private, no-store, max-age=0" } }
  );
}
