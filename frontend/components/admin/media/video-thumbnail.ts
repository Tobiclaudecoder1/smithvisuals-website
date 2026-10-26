"use client";

// ---------------------------------------------------------------------------
// Auto-Thumbnail aus einem Video: erstes Frame abgreifen und als JPEG in die
// Mediathek hochladen. Zwei Aufrufer — der Video-Feldtyp im Prop-Renderer und
// die Mediathek selbst (media-browser.tsx).
// ---------------------------------------------------------------------------

export function captureVideoFrame(videoUrl: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.preload = "auto";

    const cleanup = () => {
      video.src = "";
      video.load();
    };

    video.addEventListener(
      "seeked",
      () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 360;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(
              (blob) => {
                cleanup();
                resolve(blob);
              },
              "image/jpeg",
              0.85,
            );
          } else {
            cleanup();
            resolve(null);
          }
        } catch (error) {
          console.error("[video-thumbnail] Frame konnte nicht gelesen werden", error);
          cleanup();
          resolve(null);
        }
      },
      { once: true },
    );

    video.addEventListener(
      "error",
      () => {
        cleanup();
        resolve(null);
      },
      { once: true },
    );
    video.src = videoUrl;
    video.currentTime = 1;
  });
}

export async function uploadThumbnail(blob: Blob, baseName: string): Promise<string | null> {
  const filename = baseName.replace(/\.[^.]+$/, "") + "_thumb.jpg";
  const fd = new FormData();
  fd.append("file", blob, filename);
  fd.append("directory", "thumbnails");

  try {
    const res = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.publicUrl as string) ?? null;
  } catch (error) {
    console.error("[video-thumbnail] Upload fehlgeschlagen", error);
    return null;
  }
}
