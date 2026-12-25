import { randomUUID } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

export function imageStore({ S3_BUCKET: Bucket, IMAGE_BASE_URL }, client) {
  if (!Bucket && !IMAGE_BASE_URL) return null;
  if (
    !Bucket ||
    !IMAGE_BASE_URL ||
    new URL(IMAGE_BASE_URL).protocol !== "https:"
  )
    throw new Error("Set S3_BUCKET and an HTTPS IMAGE_BASE_URL together");
  client ??= new S3Client({});
  const base = IMAGE_BASE_URL.replace(/\/$/, "") + "/";
  return {
    async upload(image) {
      const [header, encoded] = image.split(",");
      const ContentType = header.slice(5, -7).toLowerCase();
      const Key = "stories/" + randomUUID();
      await client.send(
        new PutObjectCommand({
          Bucket,
          Key,
          ContentType,
          Body: Buffer.from(encoded, "base64"),
          CacheControl: "public, max-age=86400",
        }),
      );
      return base + Key;
    },
    async remove(url) {
      if (!url?.startsWith(base)) return;
      const Key = url.slice(base.length);
      if (!/^stories\/[a-f0-9-]{36}$/.test(Key)) return;
      try {
        await client.send(new DeleteObjectCommand({ Bucket, Key }));
      } catch {
        console.warn("Unable to remove story image", Key);
      }
    },
  };
}

// Keep old inline images readable. Only newly submitted files are uploaded.
export async function saveWithImage(store, data, write, previous) {
  if (!store || !data.image) return write(data);
  const image = await store.upload(data.image);
  let saved;
  try {
    saved = await write({ ...data, image });
  } catch (error) {
    await store.remove(image);
    throw error;
  }
  await store.remove(saved ? previous : image);
  return saved;
}
