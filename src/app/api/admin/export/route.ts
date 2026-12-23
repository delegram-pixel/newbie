import type { NextRequest } from "next/server";
import { adminHeaders } from "@/lib/admin/http";
import { requireActor, audit } from "@/lib/admin/auth";
import { evidenceCsv, evidenceReportHtml, readEvidence, scheduleCsv } from "@/lib/admin/evidence";
import { scheduleSlots } from "@/lib/admin/schedule";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireActor("export_evidence");
    const kind = request.nextUrl.searchParams.get("kind") || "evidence";
    if (kind === "schedule") {
      const data = await scheduleSlots();
      await audit(actor, "export_schedule_csv");
      return new Response(scheduleCsv(data.slots, data.event.timeZone), {
        headers: { ...adminHeaders, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="official-world-record-attempt-schedule.csv"' },
      });
    }
    const evidence = await readEvidence();
    if (kind === "report") {
      await audit(actor, "export_evidence_report");
      return new Response(evidenceReportHtml(evidence, actor.email), {
        headers: { ...adminHeaders, "Content-Type": "text/html; charset=utf-8" },
      });
    }
    await audit(actor, "export_evidence_csv");
    return new Response(evidenceCsv(evidence), {
      headers: { ...adminHeaders, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="official-world-record-attempt-evidence.csv"' },
    });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    return new Response(JSON.stringify({ message: (error as Error).message }), {
      status, headers: { ...adminHeaders, "Content-Type": "application/json" },
    });
  }
}
