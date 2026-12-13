import { isRateLimited, matchScholarships } from '../server/scholarshipService.ts';
import {
  enforceMethod,
  getClientIp,
  readJsonBody,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.ts';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;

  if (isRateLimited(getClientIp(req))) {
    sendJson(res, 429, { detail: 'Too many requests right now. Please wait a minute before trying again.' });
    return;
  }

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { detail: (err as Error).message });
    return;
  }

  const result = await matchScholarships(body);
  sendJson(res, result.status, result.body);
}
