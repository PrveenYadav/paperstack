export async function uploadImageWithImageKit(file: File): Promise<{
  url: string;
  provider: "imagekit" | "local";
}> {
  try {
    const authRes = await fetch("/api/imagekit/auth");
    if (authRes.ok) {
      const authData = await authRes.json();
      if (authData.configured) {
        const form = new FormData();
        form.append("file", file);
        form.append("fileName", file.name || `upload-${Date.now()}.png`);
        form.append("publicKey", authData.publicKey);
        form.append("signature", authData.signature);
        form.append("expire", String(authData.expire));
        form.append("token", authData.token);
        form.append("folder", "/paperstack");

        const upRes = await fetch(
          "https://upload.imagekit.io/api/v1/files/upload",
          { method: "POST", body: form }
        );
        if (upRes.ok) {
          const uploaded = await upRes.json();
          if (uploaded.url) {
            const urlWithId = uploaded.fileId
              ? `${uploaded.url}#ikId=${uploaded.fileId}`
              : uploaded.url;
            return { url: urlWithId, provider: "imagekit" };
          }
        }
      }
    }
  } catch {
    // Fallback to local data URL if ImageKit keys are not yet configured
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.readAsDataURL(file);
  });

  return { url: dataUrl, provider: "local" };
}
