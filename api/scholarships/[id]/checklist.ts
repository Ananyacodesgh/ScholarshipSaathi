import { getScholarshipChecklist } from '../../../server/scholarshipService.ts';
import {
  enforceMethod,
  extractQueryParam,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../../_lib/http.ts';

export default function handler(req: VercelLikeRequest, res: VercelLikeResponse): void {
  if (!enforceMethod(req, res, 'GET')) return;
  const rawId = extractQueryParam(req, 'id');
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    sendJson(res, 404, { detail: 'Scholarship not found.' });
    return;
  }
  const result = getScholarshipChecklist(id);
  sendJson(res, result.status, result.body);
}
