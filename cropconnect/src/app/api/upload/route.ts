import { NextRequest } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { ApiError, getClientIp, handleApiError, ok, requireUser } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;

function detectType(buffer: Buffer) {
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    buffer.length > 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    buffer.length > 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const limit = rateLimit(`upload:${user.id}:${getClientIp(request)}`, 40, 60 * 60 * 1000);
    if (!limit.allowed) throw new ApiError("Upload limit reached. Try again later.", 429);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) throw new ApiError("Choose an image to upload.", 422);
    if (file.size === 0) throw new ApiError("The selected file is empty.", 422);
    if (file.size > MAX_BYTES) throw new ApiError("Images must be 5 MB or smaller.", 422);

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectType(buffer);
    if (!detected) throw new ApiError("Only JPEG, PNG or WebP images are allowed.", 422);

    const filename = `${randomUUID()}.${detected.ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    return ok({ url: `/uploads/${filename}`, mime: detected.mime, size: file.size }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
