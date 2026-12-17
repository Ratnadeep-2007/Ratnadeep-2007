import { readFile, writeFile, rename } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

export const username = 'Ratnadeep-2007';
const api = 'https://api.github.com';
const token = process.env.GITHUB_TOKEN?.trim();
const day = 86_400_000;
const dateKey = (date) => date.toISOString().slice(0, 10);
const cacheUrl = new URL('./data.json', import.meta.url);

async function github(path, query, variables) {
  const response = await fetch(api + path, {
    method: query ? 'POST' : 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(query && { 'Content-Type': 'application/json' }),
    },
    body: query ? JSON.stringify({ query, variables }) : undefined,
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error('GitHub API returned HTTP ' + response.status);
  const result = await response.json();
  if (result.errors?.length || result.incomplete_results) {
    throw new Error('GitHub returned incomplete data');
  }
  return { result, links: response.headers.get('link') };
}

async function listRepositories() {
  const repositories = [];
  let next = '/users/' + username + '/repos?type=owner&per_page=100';
  while (next) {
    const { result, links } = await github(next);
    repositories.push(...result.filter((repo) => !repo.private));
    const url = links?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
    next = url ? new URL(url).pathname + new URL(url).search : null;
  }
  return repositories;
}

async function searchCount(endpoint, qualifier) {
  const q = encodeURIComponent('author:' + username + ' is:public ' + qualifier);
  const { result } = await github('/search/' + endpoint + '?per_page=1&q=' + q);
  if (!Number.isSafeInteger(result.total_count)) throw new Error('Missing search count');
  return result.total_count;
}

async function getStats(repositories) {
  const [repos, commits, prs, issues] = await Promise.all([
    repositories,
    searchCount('commits', ''),
    searchCount('issues', 'is:pr'),
    searchCount('issues', 'is:issue'),
  ]);
  return { commits, prs, issues, stars: repos.reduce((sum, repo) => sum + repo.stargazers_count, 0), repos: repos.length };
}

async function getLanguages(repositories) {
  const repos = (await repositories).filter((repo) => !repo.fork);
  const totals = new Map();
  for (let index = 0; index < repos.length; index += 4) {
    const batch = await Promise.all(repos.slice(index, index + 4).map(async (repo) => {
      const { result } = await github('/repos/' + repo.full_name + '/languages');
      return result;
    }));
    for (const response of batch) {
      for (const [language, bytes] of Object.entries(response)) {
        totals.set(language, (totals.get(language) ?? 0) + bytes);
      }
    }
  }
  const sorted = [...totals].filter(([, bytes]) => bytes > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'));
  const total = sorted.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (!total) return [];
  const groups = sorted.slice(0, 6);
  if (sorted.length > 6) groups.push(['Other', sorted.slice(6).reduce((sum, [, bytes]) => sum + bytes, 0)]);
  const shares = groups.map(([name, bytes]) => ({ name, percent: Math.floor(bytes * 100 / total), remainder: bytes * 100 % total }));
  let unassigned = 100 - shares.reduce((sum, share) => sum + share.percent, 0);
  for (const share of [...shares].sort((a, b) => b.remainder - a.remainder)) {
    if (!unassigned) break;
    share.percent++;
    unassigned--;
  }
  return shares.filter(({ percent }) => percent).map(({ name, percent }) => [name, percent]);
}

async function apiCalendar(from, to) {
  const query = 'query Calendar($login: String!, $from: DateTime!, $to: DateTime!) { ' +
    'user(login: $login) { contributionsCollection(from: $from, to: $to) { contributionCalendar { weeks { ' +
    'contributionDays { date contributionCount contributionLevel } } } } } }';
  const { result } = await github('/graphql', query, {
    login: username,
    from: from.toISOString(),
    to: to.toISOString(),
  });
  const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
  return result.data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays.map((entry) => [
      entry.date, entry.contributionCount, levels.indexOf(entry.contributionLevel),
    ]));
}

async function publicCalendar(from, to) {
  // The public contribution calendar also works without a GraphQL credential.
  const years = [...new Set([from.getUTCFullYear(), to.getUTCFullYear()])];
  const pages = await Promise.all(years.map(async (year) => {
    const url = 'https://github.com/users/' + username + '/contributions?from=' + year + '-01-01&to=' + year + '-12-31';
    const response = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { 'Accept-Language': 'en-US' } });
    if (!response.ok) throw new Error('Public GitHub calendar returned HTTP ' + response.status);
    const html = await response.text();
    const tooltips = new Map([...html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions?\b/g)]
      .map(([, id, count]) => [id, count === 'No' ? 0 : Number(count.replaceAll(',', ''))]));
    return [...html.matchAll(/<td\b[^>]*\bdata-date="([^"]+)"[^>]*\bid="([^"]+)"[^>]*\bdata-level="([0-4])"/g)]
      .map(([, date, id, level]) => [date, tooltips.get(id), Number(level)]);
  }));
  return pages.flat();
}

async function getCalendar() {
  const to = new Date();
  const from = new Date(Date.parse(dateKey(to)) - 364 * day);
  const expected = Array.from({ length: 365 }, (_, index) => dateKey(new Date(+from + index * day)));
  function check(entries) {
    const byDate = new Map(entries.map((entry) => [entry[0], entry]));
    return expected.map((date) => {
      const entry = byDate.get(date);
      if (!entry || !Number.isSafeInteger(entry[1]) || entry[1] < 0 || entry[2] < 0 || entry[2] > 4) {
        throw new Error('Missing or invalid contribution count for ' + date);
      }
      return entry;
    });
  }
  if (token) {
    try {
      return check(await apiCalendar(from, to));
    } catch (error) {
      console.warn(error.message + '. Trying the public contribution calendar.');
    }
  }
  return check(await publicCalendar(from, to));
}

export async function saveFile(url, content) {
  const temporary = new URL(url.href + '.' + randomUUID() + '.tmp');
  await writeFile(temporary, content);
  await rename(temporary, url);
}

export async function loadProfile() {
  let cached = {};
  try {
    const saved = JSON.parse(await readFile(cacheUrl, 'utf8'));
    if (saved.version === 1 && saved.user === username) cached = saved;
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Could not read data.json. Starting with an empty cache.');
  }
  const repositories = listRepositories();
  const sections = [
    ['stats', getStats(repositories)],
    ['languages', getLanguages(repositories)],
    ['calendar', getCalendar()],
  ];
  const results = await Promise.allSettled(sections.map(([, task]) => task));
  const data = { version: 1, user: username };
  for (const [index, [key]] of sections.entries()) {
    const result = results[index];
    if (result.status === 'fulfilled') {
      data[key] = result.value;
      console.log('Updated ' + key + ' from GitHub.');
    } else {
      data[key] = cached[key] ?? null;
      const fallback = data[key] === null ? 'showing unavailable' : 'using data.json';
      console.warn(key + ': ' + result.reason.message + '; ' + fallback + '.');
    }
  }
  await saveFile(cacheUrl, JSON.stringify(data, null, 2) + '\n');
  return data;
}
