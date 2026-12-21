import { z } from 'zod';
import type { Config } from '../config.js';

const telegramBody = z.object({ ok: z.boolean(), parameters: z.object({ retry_after: z.number().int().positive() }).optional() });
export class TelegramFailure extends Error {
  constructor(public code: string, public retryAfter?: number, public retryable = true) { super(code); }
}
export async function sendTelegram(config: Config, message: string, request = fetch) {
  if (!config.TELEGRAM_BOT_TOKEN || !config.TELEGRAM_CHAT_ID) throw new TelegramFailure('not_configured', undefined, false);
  let result: Response;
  try {
    result = await request('https://api.telegram.org/bot' + config.TELEGRAM_BOT_TOKEN + '/sendMessage', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: config.TELEGRAM_CHAT_ID, text: message, link_preview_options: { is_disabled: true } }),
    });
  } catch {
    throw new TelegramFailure('network_error');
  }
  const payload = telegramBody.safeParse(await result.json().catch(() => null));
  if (result.ok && payload.success && payload.data.ok) return;
  if (result.status === 429) {
    const delay = payload.success ? payload.data.parameters?.retry_after : undefined;
    throw new TelegramFailure('rate_limited', delay);
  }
  throw new TelegramFailure('telegram_http_' + result.status, undefined, result.status >= 500 || result.ok);
}
