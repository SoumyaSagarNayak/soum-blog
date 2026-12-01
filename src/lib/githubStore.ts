export interface GithubConfig {
  token: string;
  repo: string; // owner/repo
  branch: string;
}

export function getGithubConfig(): GithubConfig | null {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repo = process.env.GITHUB_DATA_REPO?.trim();
  const branch = process.env.GITHUB_DATA_BRANCH?.trim() || "main";
  if (!token || !repo) return null;
  return { token, repo, branch };
}

export async function readGithubJson<T>(
  cfg: GithubConfig,
  filePath: string,
  fallback: T
): Promise<{ data: T; sha: string | null }> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${filePath}?ref=${encodeURIComponent(
    cfg.branch
  )}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    cache: "no-store",
  });

  if (res.status === 404) {
    return { data: fallback, sha: null };
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${text}`);
  }

  const json = (await res.json()) as { content?: string; sha?: string };
  if (!json.content) {
    return { data: fallback, sha: json.sha ?? null };
  }

  const decoded = Buffer.from(json.content, "base64").toString("utf8");
  return {
    data: JSON.parse(decoded) as T,
    sha: json.sha ?? null,
  };
}

export async function writeGithubJson<T>(
  cfg: GithubConfig,
  filePath: string,
  data: T,
  sha: string | null,
  commitMessage: string
): Promise<void> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${filePath}`;
  const encoded = Buffer.from(JSON.stringify(data, null, 2), "utf8").toString(
    "base64"
  );

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      message: commitMessage,
      content: encoded,
      branch: cfg.branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (res.status === 409) {
    // Refresh SHA once on conflict and retry
    const latest = await readGithubJson<T>(cfg, filePath, data);
    const retry = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        message: commitMessage,
        content: encoded,
        branch: cfg.branch,
        ...(latest.sha ? { sha: latest.sha } : {}),
      }),
    });
    if (!retry.ok) {
      const text = await retry.text();
      throw new Error(`GitHub write retry failed (${retry.status}): ${text}`);
    }
    return;
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub write failed (${res.status}): ${text}`);
  }
}

export async function uploadGithubFile(
  cfg: GithubConfig,
  filePath: string,
  buffer: Buffer,
  commitMessage: string
): Promise<string> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${filePath}`;
  const encoded = buffer.toString("base64");

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      message: commitMessage,
      content: encoded,
      branch: cfg.branch,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub image upload failed (${res.status}): ${text}`);
  }

  return `https://cdn.jsdelivr.net/gh/${cfg.repo}@${cfg.branch}/${filePath}`;
}
