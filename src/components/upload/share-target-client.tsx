"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, UploadCloud } from "lucide-react";
import { useUploadManager } from "@/components/upload/upload-provider";
import { useAppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

const SHARE_INBOX_CACHE = "nomore-share-inbox";

export function ShareTargetClient() {
  const router = useRouter();
  const { enqueueFiles } = useUploadManager();
  const { openUploadModal } = useAppShell();
  const [status, setStatus] = useState<"reading" | "uploading" | "empty">(
    "reading"
  );
  const [count, setCount] = useState(0);
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    (async () => {
      try {
        if (!("caches" in window)) {
          setStatus("empty");
          return;
        }
        const cache = await caches.open(SHARE_INBOX_CACHE);
        const requests = await cache.keys();
        if (requests.length === 0) {
          setStatus("empty");
          return;
        }

        const files: File[] = [];
        for (const req of requests) {
          const res = await cache.match(req);
          if (!res) continue;
          const blob = await res.blob();
          const encodedName = res.headers.get("X-Share-Filename");
          const filename = encodedName
            ? decodeURIComponent(encodedName)
            : `shared-${files.length + 1}`;
          const mime =
            res.headers.get("Content-Type") ||
            blob.type ||
            "application/octet-stream";
          files.push(new File([blob], filename, { type: mime }));
          await cache.delete(req);
        }

        if (files.length === 0) {
          setStatus("empty");
          return;
        }

        setCount(files.length);
        setStatus("uploading");
        openUploadModal();
        enqueueFiles(files);
      } catch {
        setStatus("empty");
      }
    })();
  }, [enqueueFiles, openUploadModal]);

  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-blue/12 text-accent-blue">
        {status === "uploading" ? (
          <CheckCircle2 className="h-7 w-7" />
        ) : (
          <UploadCloud className="h-7 w-7" />
        )}
      </div>

      <h1 className="mt-5 text-xl font-semibold tracking-tight text-text-primary">
        {status === "reading"
          ? "Receiving shared media..."
          : status === "uploading"
            ? `Moving ${count} ${count === 1 ? "item" : "items"} to NOMORE`
            : "No shared files found"}
      </h1>

      <div className="mt-6">
        <Button
          variant="secondary"
          onClick={() => router.push("/dashboard")}
        >
          Back to Home
        </Button>
      </div>
    </div>
  );
}
