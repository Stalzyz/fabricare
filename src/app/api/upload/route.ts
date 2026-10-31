import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { route } from "@/lib/api";
import { HttpError } from "@/lib/http-error";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB

export const POST = route(async (req, actor) => {
  const formData = await req.formData().catch(() => null);
  if (!formData) throw new HttpError(400, "Expected multipart/form-data");

  const file = formData.get("file") as File | null;
  if (!file) throw new HttpError(400, "Missing 'file' field in upload");

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new HttpError(415, `Unsupported file type ${file.type}. Allowed: JPEG, PNG, WEBP`);
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new HttpError(413, "File exceeds maximum size of 8MB");
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const ext = file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : ".jpg";
  const uniqueName = `garment-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });

  const filePath = path.join(uploadsDir, uniqueName);
  await fs.writeFile(filePath, buffer);

  const publicUrl = `/uploads/${uniqueName}`;

  return NextResponse.json(
    {
      url: publicUrl,
      filename: uniqueName,
      size: file.size,
      mimeType: file.type,
    },
    { status: 201 }
  );
});
