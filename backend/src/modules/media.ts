import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { basename, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { and, asc, count, eq, exists, inArray, isNull, or, sql } from 'drizzle-orm';
import { type RequestHandler, type Response, type Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import type { Config } from '../config.js';
import type { Database, DatabaseWriter } from '../db/client.js';
import { career, folders, iso, media, projectMedia, projects, seo, singleton } from '../db/schema.js';
import { type Contract, HttpError, idParam, invalid, logger, missing, offset, ok, paginated, pagination, parse } from '../http.js';

const maxSize = 10 * 1024 * 1024;
const maxVideoSize = 50 * 1024 * 1024;
const maxFiles = 3;
const uuidPattern = /^[\da-f-]{36}$/;
const allowedMime = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm'] as const;
const videoMime = ['video/mp4', 'video/webm'] as const;
const docFolder = ['cv', 'certifications', 'general', 'inquiries'];
const videoFolder = ['projects', 'general'];
export type Asset = typeof media.$inferSelect;
export const publicMediaUrl = (id: string) => '/api/v1/media/' + id;
export const assetView = (asset: Asset) => ({
  id: asset.id, fileName: asset.fileName,
  url: '/api/v1/admin/media/' + asset.id + '/download',
  mimeType: asset.mimeType, sizeBytes: asset.sizeBytes, visibility: asset.visibility,
  folder: asset.folder, createdAt: iso(asset.createdAt),
});

export function detectMime(buffer: Buffer): typeof allowedMime[number] | undefined {
  if (/^%PDF-[12]\.\d/.test(buffer.subarray(0, 8).toString('ascii')) &&
    /%%EOF\s*$/.test(buffer.subarray(-1024).toString('latin1'))) return 'application/pdf';
  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
    buffer.subarray(12, 16).toString('ascii') === 'IHDR' &&
    buffer.subarray(-8).equals(Buffer.from('49454e44ae426082', 'hex'))) return 'image/png';
  if (buffer.length > 12 && buffer.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')) &&
      buffer.subarray(-2).equals(Buffer.from('ffd9', 'hex'))) return 'image/jpeg';
  if (buffer.length > 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') return 'video/mp4';
  if (buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex'))) return 'video/webm';
}

function scan(config: Config, buffer: Buffer) {
  if (!config.CLAMD_HOST) return Promise.resolve();
  return new Promise<void>((resolveScan, reject) => {
    const socket = createConnection({ host: config.CLAMD_HOST, port: config.CLAMD_PORT });
    const unavailable = () => new HttpError(503, 'SCAN_UNAVAILABLE', 'Upload scan unavailable. Retry shortly.');
    let answer = '';
    const timer = setTimeout(() => socket.destroy(unavailable()), 10_000);
    socket.on('error', () => reject(unavailable()));
    socket.on('close', () => { clearTimeout(timer); reject(unavailable()); });
    socket.on('connect', () => {
      const header = Buffer.alloc(4);
      header.writeUInt32BE(buffer.length);
      socket.write('zINSTREAM\0');
      socket.write(header);
      socket.write(buffer);
      socket.write(Buffer.alloc(4));
    });
    socket.on('data', data => {
      answer += data.toString('utf8');
      if (answer.length > 1024) socket.destroy(unavailable());
      else if (answer.includes('\0')) {
        if (answer === 'stream: OK\0') resolveScan();
        else if (answer.endsWith(' FOUND\0')) reject(invalid('File did not pass the security scan.'));
        else reject(unavailable());
        socket.destroy();
      }
    });
  });
}

export function buildMedia(db: Database, config: Config) {
  const root = resolve(config.UPLOAD_DIR);
  const pathOf = (key: string) => {
    if (!uuidPattern.test(key)) throw new Error('Invalid storage key');
    return resolve(root, key);
  };
  const init = () => mkdir(root, { recursive: true, mode: 0o700 });
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxSize, files: maxFiles, fields: 16, fieldSize: 16 * 1024, parts: 20 },
  });
  const adminUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxVideoSize, files: 1, fields: 16, fieldSize: 16 * 1024, parts: 20 },
  });
  let active = 0;
  const limitConcurrent: RequestHandler = (req, res, next) => {
    if (!req.is('multipart/form-data')) return next();
    if (active >= 4) throw new HttpError(429, 'UPLOAD_BUSY', 'Try again shortly.');
    active++;
    res.once('close', () => { active--; });
    next();
  };
  const files = [limitConcurrent, upload.array('files', maxFiles)];
  const adminFiles = [limitConcurrent, adminUpload.array('files', 1)];
  async function prepare(file: Express.Multer.File, folder: Asset['folder'], visibility: Asset['visibility']) {
    const mimeType = detectMime(file.buffer);
    const isVideo = Boolean(mimeType && (videoMime as readonly string[]).includes(mimeType));
    const limit = isVideo ? maxVideoSize : maxSize;
    if (!mimeType || mimeType !== file.mimetype || !file.size || file.size > limit ||
      (mimeType === 'application/pdf' && !docFolder.includes(folder)) ||
      (folder === 'cv' && mimeType !== 'application/pdf') ||
      (isVideo && !videoFolder.includes(folder))) {
      throw new HttpError(415, 'FILE_TYPE', 'File format or content is not allowed.');
    }
    await scan(config, file.buffer);
    const id = randomUUID();
    const suffix = {
      'application/pdf': '.pdf', 'image/png': '.png', 'image/jpeg': '.jpg',
      'image/webp': '.webp', 'video/mp4': '.mp4', 'video/webm': '.webm',
    }[mimeType];
    const stem = basename(file.originalname.replaceAll('\\', '/')).replace(/\.[^.]+$/, '')
      .replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 110);
    await writeFile(pathOf(id), file.buffer, { flag: 'wx', mode: 0o600 });
    return { id, storageKey: id, fileName: (stem || 'file') + suffix, mimeType, sizeBytes: file.size, visibility, folder };
  }
  async function get(id: string, writer: DatabaseWriter = db) {
    const [asset] = await writer.select().from(media).where(eq(media.id, id));
    if (!asset) throw missing('File');
    return asset;
  }
  async function requireImage(id: string | null | undefined, writer: DatabaseWriter) {
    if (!id) return;
    const asset = await get(id, writer);
    if (asset.visibility !== 'public' || !asset.mimeType.startsWith('image/') || asset.folder === 'inquiries') {
      throw invalid('Choose a public image from media.');
    }
  }
  async function requireVideo(id: string | null | undefined, writer: DatabaseWriter) {
    if (!id) return;
    const asset = await get(id, writer);
    if (asset.visibility !== 'public' || !asset.mimeType.startsWith('video/') || asset.folder === 'inquiries') {
      throw invalid('Choose a public video from media.');
    }
  }
  async function serve(res: Response, asset: Asset, inline = false, onSuccess?: () => Promise<unknown>) {
    let size: number;
    try { size = (await stat(pathOf(asset.storageKey))).size; } catch { throw missing('File'); }
    if (size !== asset.sizeBytes) throw missing('File');
    res.attachment(asset.fileName).type(asset.mimeType).set('Accept-Ranges', 'bytes');
    if (inline) res.set('Content-Disposition', (res.getHeader('Content-Disposition') as string).replace(/^attachment/, 'inline'));
    const range = res.req.headers.range;
    if (range && range.startsWith('bytes=')) {
      const [startText, endText] = range.slice(6).split('-');
      const start = startText ? Number.parseInt(startText, 10) : size - Number.parseInt(endText ?? '', 10);
      const end = endText && startText ? Math.min(Number.parseInt(endText, 10), size - 1) : size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start > end || start >= size) {
        res.status(416).set('Content-Range', `bytes */${size}`).end();
        return;
      }
      res.status(206).set('Content-Range', `bytes ${start}-${end}/${size}`).set('Content-Length', String(end - start + 1));
      if (res.req.method === 'HEAD') return void res.end();
      await pipeline(createReadStream(pathOf(asset.storageKey), { start, end }), res);
      return;
    }
    res.set('Content-Length', String(size));
    if (res.req.method === 'HEAD') return void res.end();
    if (onSuccess) res.once('finish', () => void onSuccess().catch(() => logger.warn('download_analytics_failed')));
    await pipeline(createReadStream(pathOf(asset.storageKey)), res);
  }
  async function publicAsset(id: string) {
    const asset = await get(id);
    if (asset.visibility !== 'public' || asset.folder === 'inquiries') throw missing('File');
    const results = await Promise.all([
      db.select({ id: projects.id }).from(projects).leftJoin(projectMedia, eq(projectMedia.projectId, projects.id))
        .where(and(eq(projects.status, 'published'), isNull(projects.deletedAt),
          or(eq(projects.thumbnailId, id), eq(projectMedia.assetId, id)))).limit(1),
      db.select({ id: career.id }).from(career).where(and(eq(career.mediaId, id), eq(career.visible, true))).limit(1),
      db.select({ key: singleton.key }).from(singleton).where(eq(singleton.mediaId, id)).limit(1),
      db.select({ id: seo.id }).from(seo).where(and(eq(seo.imageId, id), or(
        inArray(seo.route, ['', '/vi', '/en'].flatMap(prefix =>
          ['', '/about', '/projects', '/experience', '/services', '/contact', '/resume'].map(path => prefix + path || '/'))),
        exists(db.select({ id: projects.id }).from(projects).where(and(
          eq(projects.status, 'published'), isNull(projects.deletedAt),
          or(...['', '/en', '/vi'].map(prefix => eq(seo.route, sql`CONCAT(${prefix + '/projects/'}, ${projects.slug})`))),
        ))),
      ))).limit(1),
    ]);
    if (results.every(rows => rows.length === 0)) throw missing('File');
    return asset;
  }
  async function cleanOrphans(olderThan = Date.now() - 3_600_000) {
    for (const file of await readdir(root, { withFileTypes: true })) {
      if (!file.isFile() || !uuidPattern.test(file.name)) continue;
      const path = pathOf(file.name);
      try {
        if ((await stat(path)).mtimeMs >= olderThan) continue;
        const [asset] = await db.select({ id: media.id }).from(media).where(eq(media.storageKey, file.name)).limit(1);
        if (!asset) await unlink(path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
  }
  function routes(pub: Router, admin: Router, contract: Contract) {
    const uploadBody = z.strictObject({
      folder: z.enum(folders).exclude(['inquiries', 'cv']).default('general'),
      visibility: z.enum(['public', 'private']).default('private'),
    });
    const query = z.object({ ...pagination, folder: z.enum(folders).optional() });
    contract.add(pub, '', 'get', '/media/:id', { summary: 'Read media referenced by public content', binary: true },
      async (req, res) => serve(res, await publicAsset(idParam(req)), true));
    contract.add(admin, '/admin', 'get', '/media', { summary: 'List asset metadata', query, paginated: true },
      async (req, res) => {
        const params = parse(query, req.query);
        const where = params.folder ? eq(media.folder, params.folder) : undefined;
        const [rows, totals] = await Promise.all([
          db.select().from(media).where(where).orderBy(asc(media.createdAt), asc(media.id)).limit(params.limit).offset(offset(params)),
          db.select({ count: count() }).from(media).where(where),
        ]);
        paginated(res, rows.map(assetView), totals[0]?.count ?? 0, { page: params.page, limit: params.limit });
      });
    contract.add(admin, '/admin', 'post', '/media', { summary: 'Upload one asset as multipart files', body: uploadBody, multipart: true, multipartOnly: true, status: 201 },
      ...adminFiles, async (req, res) => {
        const input = parse(uploadBody, req.body ?? {});
        const parts = req.files as Express.Multer.File[] | undefined;
        if (parts?.length !== 1 || !parts[0]) throw invalid('Upload exactly one file.');
        const draft = await prepare(parts[0], input.folder, input.visibility);
        await db.insert(media).values(draft);
        ok(res, assetView(await get(draft.id)), 201);
      });
    contract.add(admin, '/admin', 'get', '/media/:id/download', { summary: 'Download asset as owner', binary: true },
      async (req, res) => serve(res, await get(idParam(req))));
    contract.add(admin, '/admin', 'delete', '/media/:id', { summary: 'Delete unreferenced media', status: 204 },
      async (req, res) => {
        const asset = await get(idParam(req));
        await db.delete(media).where(eq(media.id, asset.id));
        await unlink(pathOf(asset.storageKey)).catch(() => logger.warn('asset_unlink_deferred'));
        res.status(204).end();
      });
  }
  return { init, prepare, get, requireImage, requireVideo, serve, routes, files, cleanOrphans };
}
export type MediaStore = ReturnType<typeof buildMedia>;
export const uploadLimits = { maxFiles, maxSize, maxVideoSize, allowedMime };
