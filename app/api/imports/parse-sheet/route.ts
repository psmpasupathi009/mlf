import { apiHandler, jsonFail, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/api/guard";
import { readSheetRows } from "@/lib/imports/read-sheet";

/**
 * Turns an uploaded .xlsx into rows for the import dialog. Nothing is saved:
 * the rows then go through each import's own dry-run like a CSV would.
 */
export const POST = apiHandler(async (request) => {
  const { user, response } = await requireUser(request);
  if (!user) return response;

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonFail("VALIDATION", "Choose an Excel file", 400);
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return jsonFail("VALIDATION", "Use an .xlsx Excel file or a CSV", 400);
  }

  try {
    const rows = await readSheetRows(await file.arrayBuffer());
    return jsonOk({ rows });
  } catch (e) {
    return jsonFail(
      "VALIDATION",
      e instanceof Error && e.message.includes("too large")
        ? e.message
        : "Could not read that Excel file",
      400
    );
  }
});
