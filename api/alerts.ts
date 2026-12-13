import { subscribeAlerts } from '../server/scholarshipService.ts';
import {
  enforceMethod,
  readJsonBody,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.ts';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { detail: (err as Error).message });
    return;
  }

  const result = subscribeAlerts(body);
  sendJson(res, result.status, result.body);
}
