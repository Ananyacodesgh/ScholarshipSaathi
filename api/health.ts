import {
  enforceMethod,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.ts';

export default function handler(req: VercelLikeRequest, res: VercelLikeResponse): void {
  if (!enforceMethod(req, res, 'GET')) return;
  sendJson(res, 200, { status: 'ok' });
}
