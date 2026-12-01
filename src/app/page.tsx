import { getArchiveData } from "@/lib/store";
import { isOwnerAuthenticated } from "@/lib/auth";
import { BlogArchive } from "@/components/BlogArchive";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ years, posts }, isOwner] = await Promise.all([
    getArchiveData(),
    isOwnerAuthenticated(),
  ]);

  return (
    <BlogArchive
      initialYears={years}
      initialPosts={posts}
      initialIsOwner={isOwner}
    />
  );
}
