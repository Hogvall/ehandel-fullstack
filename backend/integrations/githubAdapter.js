import { z } from 'zod';
import { fetchWithTimeout, ExternalServiceError } from '../utils/fetchWithTimeout.js';

const AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const TOKEN_URL = 'https://github.com/login/oauth/access_token';
const API_URL = 'https://api.github.com';

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
});

const githubUserSchema = z.object({
  id: z.number().int().positive(),
  login: z.string().min(1),
  name: z.string().nullable(),
});

function apiHeaders(token) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'ehandel-hogvall',
  };
}

export function buildGitHubAuthUrl(state, codeChallenge) {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL,
    scope: 'read:user',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    allow_signup: 'false',
  });

  return `${AUTHORIZE_URL}?${params}`;
}

export async function exchangeGitHubCode(code, codeVerifier) {
  const tokenResponse = await fetchWithTimeout('GitHub', TOKEN_URL, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: process.env.GITHUB_CALLBACK_URL,
      code_verifier: codeVerifier,
    }),
  });

  const tokens = tokenResponseSchema.safeParse(await tokenResponse.json());
  if (!tokens.success) {
    throw new ExternalServiceError('GitHub', 'GitHub godkände inte inloggningen.', { status: 502 });
  }

  const userResponse = await fetchWithTimeout('GitHub', `${API_URL}/user`, {
    headers: apiHeaders(tokens.data.access_token),
  });

  const user = githubUserSchema.safeParse(await userResponse.json());
  if (!user.success) {
    throw new ExternalServiceError('GitHub', 'GitHub skickade ett oväntat svar.', { status: 502 });
  }

  return { githubId: user.data.id, login: user.data.login, name: user.data.name || user.data.login };
}

export function isAllowedAdmin(login) {
  const allowed = (process.env.ADMIN_GITHUB_LOGINS ?? '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(login.toLowerCase());
}

const issueSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  html_url: z.url(),
  created_at: z.string(),
  user: z.object({ login: z.string() }).nullable(),
  pull_request: z.unknown().optional(),
});

function issuesUrl() {
  return `${API_URL}/repos/${process.env.GITHUB_ISSUES_REPO}/issues`;
}

function toIssue(issue) {
  return {
    number: issue.number,
    title: issue.title,
    url: issue.html_url,
    createdAt: issue.created_at,
    author: issue.user?.login ?? 'okänd',
  };
}

export async function listOpenIssues() {
  const response = await fetchWithTimeout('GitHub', `${issuesUrl()}?state=open&per_page=50`, {
    headers: apiHeaders(process.env.GITHUB_ISSUES_TOKEN),
  });

  const issues = z.array(issueSchema).safeParse(await response.json());
  if (!issues.success) {
    throw new ExternalServiceError('GitHub', 'GitHub skickade ett oväntat svar.', { status: 502 });
  }

  return issues.data.filter((issue) => !issue.pull_request).map(toIssue);
}

export async function createIssue({ title, body }) {
  const response = await fetchWithTimeout('GitHub', issuesUrl(), {
    method: 'POST',
    headers: { ...apiHeaders(process.env.GITHUB_ISSUES_TOKEN), 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body }),
  });

  const issue = issueSchema.safeParse(await response.json());
  if (!issue.success) {
    throw new ExternalServiceError('GitHub', 'GitHub skickade ett oväntat svar.', { status: 502 });
  }

  return toIssue(issue.data);
}
