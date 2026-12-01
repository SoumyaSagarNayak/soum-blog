import { Redis } from "@upstash/redis";
import fs from "fs/promises";
import path from "path";
import {
  getGithubConfig,
  readGithubJson,
  writeGithubJson,
} from "./githubStore";
import type { ArchiveData, BlogPost } from "@/types/blog";

const YEARS_KEY = "soum_blogs:years";
const POSTS_KEY = "soum_blogs:posts";
const VISITS_KEY = "soum_blogs:visits";
const GH_YEARS_PATH = "data/years.json";
const GH_POSTS_PATH = "data/posts.json";
const GH_STATS_PATH = "data/stats.json";
const LOCAL_DB_PATH = path.join(process.cwd(), ".data", "blogs.json");

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return new Redis({ url, token });
}

async function readLocalStore(): Promise<{
  years: number[];
  posts: BlogPost[];
  visits: number;
}> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as {
      years?: number[];
      posts?: BlogPost[];
      visits?: number;
    };
    const years =
      Array.isArray(parsed.years) && parsed.years.length > 0
        ? parsed.years
        : [new Date().getFullYear()];
    const posts = Array.isArray(parsed.posts) ? parsed.posts : [];
    const visits = typeof parsed.visits === "number" ? parsed.visits : 0;
    return { years, posts, visits };
  } catch {
    return { years: [new Date().getFullYear()], posts: [], visits: 0 };
  }
}

async function writeLocalStore(data: {
  years: number[];
  posts: BlogPost[];
  visits?: number;
}): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  let visits = data.visits;
  if (visits === undefined) {
    const existing = await readLocalStore();
    visits = existing.visits;
  }
  await fs.writeFile(
    LOCAL_DB_PATH,
    JSON.stringify({ years: data.years, posts: data.posts, visits }, null, 2),
    "utf8"
  );
}

function sortYearsDesc(years: number[]): number[] {
  return Array.from(new Set(years)).sort((a, b) => b - a);
}

function sortPostsDesc(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const dateDiff = b.publishedDate.localeCompare(a.publishedDate);
    if (dateDiff !== 0) return dateDiff;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function getArchiveData(): Promise<ArchiveData> {
  const gh = getGithubConfig();
  if (gh) {
    const [yearsRes, postsRes] = await Promise.all([
      readGithubJson<number[]>(gh, GH_YEARS_PATH, [new Date().getFullYear()]),
      readGithubJson<BlogPost[]>(gh, GH_POSTS_PATH, []),
    ]);
    return {
      years: sortYearsDesc(
        yearsRes.data.length > 0 ? yearsRes.data : [new Date().getFullYear()]
      ),
      posts: sortPostsDesc(postsRes.data),
      storageMode: "github",
    };
  }

  const redis = getRedisClient();
  if (redis) {
    const [rawYears, rawPosts] = await Promise.all([
      redis.get<number[]>(YEARS_KEY),
      redis.get<BlogPost[]>(POSTS_KEY),
    ]);

    const years = sortYearsDesc(
      Array.isArray(rawYears) && rawYears.length > 0
        ? rawYears
        : [new Date().getFullYear()]
    );
    const posts = sortPostsDesc(Array.isArray(rawPosts) ? rawPosts : []);
    return { years, posts, storageMode: "upstash" };
  }

  const local = await readLocalStore();
  return {
    years: sortYearsDesc(local.years),
    posts: sortPostsDesc(local.posts),
    storageMode: "local",
  };
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const { posts } = await getArchiveData();
  return posts.find((p) => p.slug === slug) ?? null;
}

export async function addYearFolder(year: number): Promise<number[]> {
  const gh = getGithubConfig();
  if (gh) {
    const yearsRes = await readGithubJson<number[]>(gh, GH_YEARS_PATH, [
      new Date().getFullYear(),
    ]);
    const nextYears = sortYearsDesc([...yearsRes.data, year]);
    await writeGithubJson(
      gh,
      GH_YEARS_PATH,
      nextYears,
      yearsRes.sha,
      `Add year folder ${year}`
    );
    return nextYears;
  }

  const redis = getRedisClient();
  if (redis) {
    const rawYears =
      (await redis.get<number[]>(YEARS_KEY)) ?? [new Date().getFullYear()];
    const nextYears = sortYearsDesc([...rawYears, year]);
    await redis.set(YEARS_KEY, nextYears);
    return nextYears;
  }

  const local = await readLocalStore();
  const nextYears = sortYearsDesc([...local.years, year]);
  await writeLocalStore({ years: nextYears, posts: local.posts });
  return nextYears;
}

export async function renameYearFolder(
  oldYear: number,
  newYear: number
): Promise<{ years: number[]; posts: BlogPost[] }> {
  const applyRename = (rawYears: number[], rawPosts: BlogPost[]) => {
    const years = sortYearsDesc(
      rawYears.map((y) => (y === oldYear ? newYear : y)).concat(newYear)
    );
    const posts = sortPostsDesc(
      rawPosts.map((p) =>
        p.year === oldYear
          ? { ...p, year: newYear, updatedAt: new Date().toISOString() }
          : p
      )
    );
    return { years, posts };
  };

  const gh = getGithubConfig();
  if (gh) {
    const [yearsRes, postsRes] = await Promise.all([
      readGithubJson<number[]>(gh, GH_YEARS_PATH, []),
      readGithubJson<BlogPost[]>(gh, GH_POSTS_PATH, []),
    ]);
    const next = applyRename(yearsRes.data, postsRes.data);
    await Promise.all([
      writeGithubJson(
        gh,
        GH_YEARS_PATH,
        next.years,
        yearsRes.sha,
        `Rename year ${oldYear} -> ${newYear}`
      ),
      writeGithubJson(
        gh,
        GH_POSTS_PATH,
        next.posts,
        postsRes.sha,
        `Move posts from ${oldYear} to ${newYear}`
      ),
    ]);
    return next;
  }

  const redis = getRedisClient();
  if (redis) {
    const [rawYears, rawPosts] = await Promise.all([
      redis.get<number[]>(YEARS_KEY),
      redis.get<BlogPost[]>(POSTS_KEY),
    ]);
    const next = applyRename(rawYears ?? [], rawPosts ?? []);
    await Promise.all([
      redis.set(YEARS_KEY, next.years),
      redis.set(POSTS_KEY, next.posts),
    ]);
    return next;
  }

  const local = await readLocalStore();
  const next = applyRename(local.years, local.posts);
  await writeLocalStore(next);
  return next;
}

export async function removeYearFolder(
  year: number,
  moveToYear?: number
): Promise<{ years: number[]; posts: BlogPost[] }> {
  const transform = (rawYears: number[], rawPosts: BlogPost[]) => {
    const baseYears = rawYears.filter((y) => y !== year);
    const years = sortYearsDesc(
      moveToYear ? [...baseYears, moveToYear] : baseYears
    );
    const posts = sortPostsDesc(
      moveToYear
        ? rawPosts.map((p) =>
            p.year === year
              ? { ...p, year: moveToYear, updatedAt: new Date().toISOString() }
              : p
          )
        : rawPosts.filter((p) => p.year !== year)
    );
    return { years, posts };
  };

  const gh = getGithubConfig();
  if (gh) {
    const [yearsRes, postsRes] = await Promise.all([
      readGithubJson<number[]>(gh, GH_YEARS_PATH, []),
      readGithubJson<BlogPost[]>(gh, GH_POSTS_PATH, []),
    ]);
    const next = transform(yearsRes.data, postsRes.data);
    await Promise.all([
      writeGithubJson(
        gh,
        GH_YEARS_PATH,
        next.years,
        yearsRes.sha,
        `Delete year ${year}`
      ),
      writeGithubJson(
        gh,
        GH_POSTS_PATH,
        next.posts,
        postsRes.sha,
        moveToYear
          ? `Move posts from ${year} to ${moveToYear}`
          : `Delete posts in ${year}`
      ),
    ]);
    return next;
  }

  const redis = getRedisClient();
  if (redis) {
    const [rawYears, rawPosts] = await Promise.all([
      redis.get<number[]>(YEARS_KEY),
      redis.get<BlogPost[]>(POSTS_KEY),
    ]);
    const next = transform(rawYears ?? [], rawPosts ?? []);
    await Promise.all([
      redis.set(YEARS_KEY, next.years),
      redis.set(POSTS_KEY, next.posts),
    ]);
    return next;
  }

  const local = await readLocalStore();
  const next = transform(local.years, local.posts);
  await writeLocalStore(next);
  return next;
}

export async function saveBlogPost(post: BlogPost): Promise<BlogPost> {
  const mergePost = (rawYears: number[], rawPosts: BlogPost[]) => {
    const years = sortYearsDesc([...rawYears, post.year]);
    const idx = rawPosts.findIndex((p) => p.id === post.id);
    const posts = sortPostsDesc(
      idx >= 0
        ? rawPosts.map((p) => (p.id === post.id ? post : p))
        : [post, ...rawPosts]
    );
    return { years, posts };
  };

  const gh = getGithubConfig();
  if (gh) {
    const [yearsRes, postsRes] = await Promise.all([
      readGithubJson<number[]>(gh, GH_YEARS_PATH, []),
      readGithubJson<BlogPost[]>(gh, GH_POSTS_PATH, []),
    ]);
    const next = mergePost(yearsRes.data, postsRes.data);
    await Promise.all([
      writeGithubJson(
        gh,
        GH_YEARS_PATH,
        next.years,
        yearsRes.sha,
        `Ensure year ${post.year}`
      ),
      writeGithubJson(
        gh,
        GH_POSTS_PATH,
        next.posts,
        postsRes.sha,
        `Save post: ${post.title}`
      ),
    ]);
    return post;
  }

  const redis = getRedisClient();
  if (redis) {
    const [rawYears, rawPosts] = await Promise.all([
      redis.get<number[]>(YEARS_KEY),
      redis.get<BlogPost[]>(POSTS_KEY),
    ]);
    const next = mergePost(rawYears ?? [], rawPosts ?? []);
    await Promise.all([
      redis.set(YEARS_KEY, next.years),
      redis.set(POSTS_KEY, next.posts),
    ]);
    return post;
  }

  const local = await readLocalStore();
  const next = mergePost(local.years, local.posts);
  await writeLocalStore(next);
  return post;
}

export async function removeBlogPost(id: string): Promise<boolean> {
  const gh = getGithubConfig();
  if (gh) {
    const postsRes = await readGithubJson<BlogPost[]>(gh, GH_POSTS_PATH, []);
    const nextPosts = postsRes.data.filter((p) => p.id !== id);
    if (nextPosts.length === postsRes.data.length) return false;
    await writeGithubJson(
      gh,
      GH_POSTS_PATH,
      nextPosts,
      postsRes.sha,
      `Delete post ${id}`
    );
    return true;
  }

  const redis = getRedisClient();
  if (redis) {
    const rawPosts = (await redis.get<BlogPost[]>(POSTS_KEY)) ?? [];
    const nextPosts = rawPosts.filter((p) => p.id !== id);
    if (nextPosts.length === rawPosts.length) return false;
    await redis.set(POSTS_KEY, nextPosts);
    return true;
  }

  const local = await readLocalStore();
  const nextPosts = local.posts.filter((p) => p.id !== id);
  if (nextPosts.length === local.posts.length) return false;
  await writeLocalStore({ years: local.years, posts: nextPosts });
  return true;
}

export async function togglePostLike(
  id: string,
  action: "like" | "unlike"
): Promise<number | null> {
  const delta = action === "like" ? 1 : -1;

  const gh = getGithubConfig();
  if (gh) {
    const postsRes = await readGithubJson<BlogPost[]>(gh, GH_POSTS_PATH, []);
    let updatedLikes: number | null = null;
    const nextPosts = postsRes.data.map((p) => {
      if (p.id !== id) return p;
      updatedLikes = Math.max(0, (p.likes ?? 0) + delta);
      return { ...p, likes: updatedLikes };
    });
    if (updatedLikes === null) return null;
    await writeGithubJson(
      gh,
      GH_POSTS_PATH,
      nextPosts,
      postsRes.sha,
      `Update likes on ${id}`
    );
    return updatedLikes;
  }

  const redis = getRedisClient();
  if (redis) {
    const rawPosts = (await redis.get<BlogPost[]>(POSTS_KEY)) ?? [];
    let updatedLikes: number | null = null;
    const nextPosts = rawPosts.map((p) => {
      if (p.id !== id) return p;
      updatedLikes = Math.max(0, (p.likes ?? 0) + delta);
      return { ...p, likes: updatedLikes };
    });
    if (updatedLikes === null) return null;
    await redis.set(POSTS_KEY, nextPosts);
    return updatedLikes;
  }

  const local = await readLocalStore();
  let updatedLikes: number | null = null;
  const nextPosts = local.posts.map((p) => {
    if (p.id !== id) return p;
    updatedLikes = Math.max(0, (p.likes ?? 0) + delta);
    return { ...p, likes: updatedLikes };
  });
  if (updatedLikes === null) return null;
  await writeLocalStore({ years: local.years, posts: nextPosts });
  return updatedLikes;
}

export async function getSiteVisits(): Promise<number> {
  const gh = getGithubConfig();
  if (gh) {
    const statsRes = await readGithubJson<{ visits: number }>(
      gh,
      GH_STATS_PATH,
      { visits: 0 }
    );
    return statsRes.data.visits ?? 0;
  }

  const redis = getRedisClient();
  if (redis) {
    const count = await redis.get<number>(VISITS_KEY);
    return typeof count === "number" ? count : 0;
  }

  const local = await readLocalStore();
  return local.visits;
}

export async function incrementSiteVisits(): Promise<number> {
  const gh = getGithubConfig();
  if (gh) {
    const statsRes = await readGithubJson<{ visits: number }>(
      gh,
      GH_STATS_PATH,
      { visits: 0 }
    );
    const nextVisits = (statsRes.data.visits ?? 0) + 1;
    await writeGithubJson(
      gh,
      GH_STATS_PATH,
      { visits: nextVisits },
      statsRes.sha,
      `Increment site visits (${nextVisits})`
    );
    return nextVisits;
  }

  const redis = getRedisClient();
  if (redis) {
    return await redis.incr(VISITS_KEY);
  }

  const local = await readLocalStore();
  const nextVisits = local.visits + 1;
  await writeLocalStore({
    years: local.years,
    posts: local.posts,
    visits: nextVisits,
  });
  return nextVisits;
}
