import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import crypto from "crypto";
import { getRuntimeEnv } from "@/lib/env";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const publicKey = getRuntimeEnv("NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY");
  const privateKey = getRuntimeEnv("IMAGEKIT_PRIVATE_KEY");
  const urlEndpoint = getRuntimeEnv("NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT");

  if (!publicKey || !privateKey || !urlEndpoint) {
    return NextResponse.json(
      { configured: false, error: "ImageKit keys not configured" },
      { status: 200 }
    );
  }

  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 1800; // 30 mins
  const signature = crypto
    .createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return NextResponse.json({
    configured: true,
    token,
    expire,
    signature,
    publicKey,
    urlEndpoint,
  });
}
