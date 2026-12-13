import type { IncomingMessage, ServerResponse } from 'node:http';

export interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
}

export function sendJson(res: VercelLikeResponse, statusCode: number, data: unknown): void {
  const statusFn = res.status;
  if (typeof statusFn === 'function' && typeof res.json === 'function') {
    const nextRes = statusFn.call(res, statusCode);
    if (typeof nextRes.json === 'function') {
      nextRes.json(data);
      return;
    }
  }
  const payload = JSON.stringify(data);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(payload));
  res.end(payload);
}

export function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  if (Array.isArray(fwd) && fwd.length > 0) {
    return fwd[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function enforceMethod(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
  allowedMethod: 'GET' | 'POST'
): boolean {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', `${allowedMethod}, OPTIONS`);
    res.end();
    return false;
  }
  if (req.method !== allowedMethod) {
    res.setHeader('Allow', allowedMethod);
    sendJson(res, 405, { detail: `Method ${req.method || 'UNKNOWN'} not allowed.` });
    return false;
  }
  return true;
}

export async function readJsonBody(req: VercelLikeRequest, maxBytes = 64 * 1024): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        throw new Error('Request payload too large.');
      }
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > maxBytes) {
        throw new Error('Request payload too large.');
      }
      const str = req.body.toString('utf8');
      return str.trim() ? JSON.parse(str) : {};
    }
    return req.body;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.byteLength;
      if (totalBytes > maxBytes) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

export function extractQueryParam(req: VercelLikeRequest, key: string): string {
  const fromQuery = req.query?.[key];
  if (typeof fromQuery === 'string') return fromQuery;
  if (Array.isArray(fromQuery) && fromQuery.length > 0) return fromQuery[0];

  const url = new URL(req.url || '/', 'http://localhost');
  return url.searchParams.get(key) || '';
}
