import crypto from "crypto";
import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getGithubConfig, uploadGithubFile } from "@/lib/githubStore";

export async function POST(request: Request) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    // 1. GitHub Data Repo (zero-quota CDN via jsDelivr)
    const gh = getGithubConfig();
    if (gh) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const safeName = file.name
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, "-")
        .replace(/-+/g, "-");
      const filePath = `images/${Date.now()}-${crypto
        .randomBytes(3)
        .toString("hex")}-${safeName}`;
      const cdnUrl = await uploadGithubFile(
        gh,
        filePath,
        buffer,
        `Upload image ${safeName}`
      );
      return NextResponse.json({ url: cdnUrl, provider: "github" });
    }

    // 2. Optional Cloudinary fallback
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "soum-blogs";
      const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto
        .createHash("sha1")
        .update(signatureBase)
        .digest("hex");

      const uploadData = new FormData();
      uploadData.append("file", file);
      uploadData.append("api_key", apiKey);
      uploadData.append("timestamp", String(timestamp));
      uploadData.append("folder", folder);
      uploadData.append("signature", signature);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: uploadData,
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json(
          { error: `Cloudinary upload failed: ${errText}` },
          { status: 502 }
        );
      }

      const json = (await res.json()) as { secure_url?: string };
      if (!json.secure_url) {
        return NextResponse.json(
          { error: "Cloudinary did not return an image URL." },
          { status: 502 }
        );
      }

      return NextResponse.json({ url: json.secure_url, provider: "cloudinary" });
    }

    // 3. Local dev fallback: compressed WebP data URL
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mime = file.type || "image/webp";
    return NextResponse.json({
      url: `data:${mime};base64,${base64}`,
      provider: "inline",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Image upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
