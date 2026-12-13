import { listScholarships } from '../server/scholarshipService.ts';
import {
  enforceMethod,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.ts';

export default function handler(req: VercelLikeRequest, res: VercelLikeResponse): void {
  if (!enforceMethod(req, res, 'GET')) return;
  const result = listScholarships();
  sendJson(res, result.status, result.body);
}
