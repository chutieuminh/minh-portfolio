import { readFile, readlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const repo = 'https://api.github.com/repos/chutieuminh/minh-portfolio';
const workflow = '/actions/workflows/portfolio.yml';
const branch = 'main';
const stateFile = join(process.env.STATE_DIRECTORY, 'last-dispatch.json');
const token = (await readFile(join(process.env.CREDENTIALS_DIRECTORY, 'github-token'), 'utf8')).trim();
if (!/^github_pat_[A-Za-z0-9_]+$/.test(token)) {
  throw new Error('Configure a valid fine-grained GitHub Actions token');
}

async function github(path, options = {}) {
  const response = await fetch(repo + path, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('GitHub API returned HTTP ' + response.status);
  return response.status === 204 ? null : response.json();
}

const { stdout } = await promisify(execFile)('/usr/bin/git', [
  '-c', 'credential.helper=', 'ls-remote', '--exit-code',
  'https://github.com/chutieuminh/minh-portfolio.git', 'refs/heads/' + branch,
], { encoding: 'utf8', timeout: 15000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
const [sha] = stdout.trim().split(/\s+/);
if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Unexpected GitHub branch reference');
const active = basename(await readlink('/opt/minh-portfolio/live/current')).split('.')[0];
if (active === sha) process.exit(0);

const { workflow_runs: runs } = await github(
  workflow + '/runs?branch=' + branch + '&head_sha=' + sha + '&per_page=50',
);
for (const run of runs.filter(run => run.head_sha === sha && run.head_branch === branch)) {
  if (run.status !== 'completed' || run.conclusion === 'failure') process.exit(0);
  const { jobs } = await github('/actions/runs/' + run.id + '/jobs');
  if (jobs.some(job => job.name === 'deploy' && job.conclusion !== 'skipped')) process.exit(0);
}

let previous;
try {
  previous = JSON.parse(await readFile(stateFile, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (previous?.sha === sha && Date.now() - previous.sentAt < 10 * 60_000) process.exit(0);

await github(workflow + '/dispatches', {
  method: 'POST',
  body: JSON.stringify({ ref: branch, inputs: { deploy: 'true' } }),
});
await writeFile(stateFile, JSON.stringify({ sha, sentAt: Date.now() }), { mode: 0o600 });
console.log('Requested a portfolio deployment for ' + sha);
