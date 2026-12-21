import { createHash, randomUUID } from 'node:crypto';
import { type Request, type Response, type Router, type RequestHandler } from 'express';
import { z } from 'zod';
import pino from 'pino';
import { responseFor } from './response-schemas.js';

export const logger = pino({ base: undefined });
export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: { field: string; message: string }[]) {
    super(message);
  }
}
export const missing = (name = 'Resource') => new HttpError(404, 'NOT_FOUND', name + ' not found.');
export const conflict = (message: string) => new HttpError(409, 'CONFLICT', message);
export const invalid = (message: string) => new HttpError(422, 'VALIDATION_ERROR', message);
export const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
export function dbCode(error: unknown): string | undefined {
  if (error instanceof Error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code ?? dbCode(error.cause);
  }
}
export function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new HttpError(422, 'VALIDATION_ERROR', 'Review the submitted fields.',
    result.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })));
}
export function ok<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ success: true, data });
}
export const pagination = {
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
export type Page = { page: number; limit: number };
export function paginated<T>(res: Response, data: T[], total: number, page: Page) {
  res.json({ success: true, data, meta: { ...page, total, totalPages: Math.ceil(total / page.limit) } });
}
export const offset = (page: Page) => (page.page - 1) * page.limit;
export const idParam = (req: Request, key = 'id') => parse(z.uuid(), req.params[key]);
export const requestLog: RequestHandler = (req, res, next) => {
  const started = performance.now();
  const id = randomUUID();
  res.setHeader('X-Request-Id', id);
  res.once('finish', () => logger.info({
    requestId: id, method: req.method, route: req.route?.path ?? 'unmatched',
    status: res.statusCode, durationMs: Math.round(performance.now() - started),
  }, 'http_request'));
  next();
};

type Operation = {
  summary: string;
  query?: z.ZodObject;
  body?: z.ZodType;
  response?: z.ZodType;
  status?: number;
  binary?: boolean;
  multipart?: boolean;
  multipartOnly?: boolean;
  paginated?: boolean;
  idempotency?: boolean;
};
type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';
const toSchema = (schema: z.ZodType, io: 'input' | 'output' = 'input') => {
  const json = z.toJSONSchema(schema, { io, unrepresentable: 'any', target: 'draft-2020-12' });
  delete json.$schema;
  return json;
};
export function createContract() {
  const paths: Record<string, Record<string, unknown>> = {};
  function add(router: Router, prefix: string, method: Method, path: string, spec: Operation, ...handlers: RequestHandler[]) {
    const apiPath = prefix + path.replace(/:([a-zA-Z]+)/g, '{$1}');
    const secured = apiPath.startsWith('/admin') && apiPath !== '/admin/auth/login';
    const pathParams = [...apiPath.matchAll(/\{([^}]+)\}/g)].map(match =>
      ({ name: match[1], in: 'path', required: true, schema: {
        type: 'string', ...(match[1] === 'id' || match[1] === 'assetId' ? { format: 'uuid' } : {}),
      } }));
    const querySchema = spec.query ? toSchema(spec.query) : undefined;
    const params: unknown[] = [...pathParams, ...Object.entries(querySchema?.properties ?? {}).map(([name, schema]) =>
      ({ name, in: 'query', required: querySchema?.required?.includes(name) ?? false, schema }))];
    if (spec.idempotency) params.push({ name: 'Idempotency-Key', in: 'header', required: true, schema: { type: 'string', minLength: 16, maxLength: 128 } });
    if (method !== 'get') params.push({ name: 'Origin', in: 'header', required: true, schema: { type: 'string' } });
    const status = spec.status ?? 200;
    const responseSchema = !spec.binary && status !== 204
      ? toSchema(spec.response ?? responseFor(apiPath, method, spec.paginated ?? false), 'output') : {};
    const success = status === 204 ? undefined : spec.binary
      ? { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } }
      : { 'application/json': { schema: {
        type: 'object', required: ['success', 'data', ...(spec.paginated ? ['meta'] : [])],
        properties: { success: { const: true }, data: responseSchema, ...(spec.paginated ? {
          meta: { $ref: '#/components/schemas/Pagination' },
        } : {}) },
      } } };
    const errors = Object.fromEntries([400, 401, 403, 404, 409, 413, 415, 422, 429, 500].map(code =>
      [code, { $ref: '#/components/responses/Error' }]));
    const bodySchema = spec.body ? toSchema(spec.body) : toSchema(z.object({}));
    const body = spec.multipart ? { type: 'object', ...bodySchema, properties: {
      ...bodySchema.properties, files: { type: 'array', minItems: spec.multipartOnly ? 1 : 0, maxItems: spec.multipartOnly ? 1 : 3,
        items: { type: 'string', format: 'binary' } },
    } } : bodySchema;
    (paths[apiPath] ??= {})[method] = {
      summary: spec.summary, parameters: params,
      ...(secured ? { security: [{ OwnerSession: [] }] } : {}),
      ...(spec.body || spec.multipart ? { requestBody: { required: true, content: {
        ...(spec.body && !spec.multipartOnly ? { 'application/json': { schema: bodySchema,
            ...(spec.idempotency ? { example: {
              fullName: 'Example Contact', email: 'contact@example.test', type: 'general',
              brief: 'I would like to discuss a portfolio development project.', privacyAccepted: true,
            } } : {}) } } : {}),
        ...(spec.multipart ? { 'multipart/form-data': { schema: body } } : {}),
      } } } : {}),
      responses: { ...errors, [status]: { description: 'Success', ...(success ? { content: success } : {}) },
        ...(apiPath === '/projects/{slug}' ? { 308: { description: 'Project slug moved permanently',
          headers: { Location: { schema: { type: 'string' } } } } } : {}),
        ...(spec.idempotency ? { 200: { description: 'Idempotent replay', content: success } } : {}) },
    };
    router[method](path, ...handlers);
  }
  const document = (production: boolean) => ({
    openapi: '3.1.0',
    info: { title: 'Trần Ngọc Minh Portfolio API', version: '1.0.0' },
    servers: [{ url: '/api/v1' }], paths,
    components: {
      securitySchemes: { OwnerSession: { type: 'apiKey', in: 'cookie', name: production ? '__Host-portfolio_owner' : 'portfolio_owner' } },
      schemas: {
        Pagination: { type: 'object', required: ['page', 'limit', 'total', 'totalPages'],
          properties: Object.fromEntries(['page', 'limit', 'total', 'totalPages'].map(key => [key, { type: 'integer' }])) },
      },
      responses: { Error: { description: 'Request failed', content: { 'application/json': {
        schema: { type: 'object', required: ['success', 'error'], properties: { success: { const: false },
          error: { type: 'object', required: ['code', 'message'], properties: {
            code: { type: 'string' }, message: { type: 'string' },
            details: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } },
          } } } },
        example: { success: false, error: { code: 'NOT_FOUND', message: 'Resource not found.' } },
      } } } },
    },
  });
  return { add, document };
}
export type Contract = ReturnType<typeof createContract>;
