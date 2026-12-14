import { apiHandler, jsonOk } from "@/lib/api/response";
import { authorizeCron } from "@/lib/api/cron-auth";
import { runTaskDueRemindJob } from "@/lib/services/task-due-remind.job";

export const maxDuration = 60;

/**
 * Daily: remind assignee + creator of unfinished work due today / tomorrow.
 * Vercel Cron: GET /api/cron/task-due-remind
 * Manual: POST with Authorization: Bearer <CRON_SECRET> or x-cron-secret
 */
async function handleCron(request: Request) {
  const denied = authorizeCron(request);
  if (denied) return denied;
  return jsonOk(await runTaskDueRemindJob());
}

export const GET = apiHandler(async (request) => handleCron(request));
export const POST = apiHandler(async (request) => handleCron(request));
