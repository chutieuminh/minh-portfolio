import { z } from 'zod';

const profile = z.object({ public_repos: z.number(), followers: z.number() });
const repo = z.object({
  name: z.string(), description: z.string().nullable(), language: z.string().nullable(),
  stargazers_count: z.number(), updated_at: z.string(), html_url: z.url({ hostname: /^github\.com$/, protocol: /^https$/ }),
  private: z.boolean(), fork: z.boolean(),
});
const events = z.array(z.object({ type: z.string(), public: z.boolean(),
  payload: z.object({ size: z.number().int().nonnegative().optional() }).optional() }));
const ttl = 10 * 60_000;
const staleTtl = 24 * 60 * 60_000;

function empty(username: string | undefined, fallbackReason: string) {
  return { username: username ?? null, profileUrl: username ? 'https://github.com/' + username : null,
    available: false, fallbackReason, publicRepos: null, followers: null, recentCommitsCount: null,
    lastUpdatedAt: null, topLanguages: [] as string[], recentRepos: [] as {
      name: string; description: string; language: string | null; stars: number; updatedAt: string; url: string;
    }[] };
}
type Activity = Omit<ReturnType<typeof empty>, 'publicRepos' | 'followers' | 'recentCommitsCount' | 'lastUpdatedAt' | 'fallbackReason'> & {
  publicRepos: number | null; followers: number | null; recentCommitsCount: number | null; lastUpdatedAt: string | null; fallbackReason?: string;
};
class GitHubUnavailable extends Error {
  constructor(public retryAt: number) { super('GitHub unavailable'); }
}
export function buildGitHub(username?: string, request = fetch) {
  let cached: Activity | undefined;
  let freshUntil = 0;
  let retryAt = 0;
  let pending: Promise<Activity> | undefined;
  async function get<T>(path: string, schema: z.ZodType<T>) {
    const response = await request('https://api.github.com' + path, {
      signal: AbortSignal.timeout(4500), redirect: 'error',
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-backend', 'X-GitHub-Api-Version': '2022-11-28' },
    });
    if (!response.ok) {
      const retryHeader = response.headers.get('retry-after');
      let retryAfterUntil = 0;
      if (retryHeader) {
        const seconds = Number(retryHeader);
        if (Number.isFinite(seconds)) {
          retryAfterUntil = Date.now() + seconds * 1000;
        } else {
          const parsedDate = Date.parse(retryHeader);
          if (Number.isFinite(parsedDate)) retryAfterUntil = parsedDate;
        }
      }
      const resetSeconds = Number(response.headers.get('x-ratelimit-reset') ?? 0);
      const reset = Number.isFinite(resetSeconds) ? resetSeconds * 1000 : 0;
      throw new GitHubUnavailable(response.status === 403 || response.status === 429
        ? Math.max(Date.now() + 60_000, retryAfterUntil, reset) : Date.now() + 60_000);
    }
    return schema.parse(await response.json());
  }
  const fallback = () => cached && Date.now() < freshUntil + staleTtl
    ? { ...cached, fallbackReason: 'cached' } : empty(username, 'temporarily_unavailable');
  async function refresh(handle: string) {
    try {
      const user = '/users/' + encodeURIComponent(handle);
      const [p, repos, activity] = await Promise.all([
        get(user, profile), get(user + '/repos?sort=updated&per_page=30&type=owner', z.array(repo)),
        get(user + '/events/public?per_page=30', events),
      ]);
      const visible = repos.filter(r => !r.private);
      const languageCounts = new Map<string, number>();
      for (const r of visible) if (r.language && !r.fork) languageCounts.set(r.language, (languageCounts.get(r.language) ?? 0) + 1);
      const push = activity.filter(e => e.type === 'PushEvent' && e.public && e.payload?.size !== undefined);
      cached = {
        username: handle, profileUrl: 'https://github.com/' + handle, available: true,
        publicRepos: p.public_repos, followers: p.followers,
        recentCommitsCount: push.length ? push.reduce((sum, e) => sum + (e.payload?.size ?? 0), 0) : null,
        lastUpdatedAt: new Date().toISOString(),
        topLanguages: [...languageCounts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([language]) => language),
        recentRepos: visible.slice(0, 6).map(r => ({
          name: r.name, description: r.description ?? '', language: r.language,
          stars: r.stargazers_count, updatedAt: r.updated_at, url: r.html_url,
        })),
      };
      freshUntil = Date.now() + ttl;
      return cached;
    } catch (error) {
      retryAt = error instanceof GitHubUnavailable && Number.isFinite(error.retryAt) ? error.retryAt : Date.now() + 60_000;
      return fallback();
    } finally { pending = undefined; }
  }
  return async (enabled = true): Promise<Activity> => {
    if (!username || !enabled) return empty(username, enabled ? 'not_configured' : 'disabled');
    if (cached && Date.now() < freshUntil) return cached;
    if (Date.now() < retryAt) return fallback();
    return pending ??= refresh(username);
  };
}
