import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import path from "path";

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME!;
const PUBLIC_URL = process.env.R2_PUBLIC_URL!;

function randomKey(folder: string, originalName: string): string {
  const ext  = path.extname(originalName) || "";
  const rand = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return `${folder}/${rand}${ext}`;
}

export async function uploadToR2(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder = "uploads",
): Promise<string> {
  const key = randomKey(folder, originalName);
  await r2.send(
    new PutObjectCommand({
      Bucket:      BUCKET,
      Key:         key,
      Body:        buffer,
      ContentType: mimeType,
    }),
  );
  return `${PUBLIC_URL}/${key}`;
}

export async function deleteFromR2(publicUrl: string): Promise<void> {
  const key = publicUrl.replace(`${PUBLIC_URL}/`, "");
  await r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
