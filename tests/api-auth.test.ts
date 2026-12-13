import { describe, expect, it } from "vitest";
import { GET as getMedia } from "@/app/api/media/route";
import { POST as initUpload } from "@/app/api/uploads/init/route";
import { GET as getAlbums } from "@/app/api/albums/route";
import { DELETE as deleteAccount } from "@/app/api/account/route";

describe("API authorization enforcement", () => {
  it("rejects unauthenticated requests to protected API endpoints", async () => {
    const mediaRes = await getMedia(new Request("http://localhost:3000/api/media"));
    expect(mediaRes).toBeDefined();
    expect([401, 503]).toContain(mediaRes!.status);

    const uploadRes = await initUpload(
      new Request("http://localhost:3000/api/uploads/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(uploadRes).toBeDefined();
    expect([401, 503]).toContain(uploadRes!.status);

    const albumsRes = await getAlbums();
    expect(albumsRes).toBeDefined();
    expect([401, 503]).toContain(albumsRes!.status);

    const deleteRes = await deleteAccount(
      new Request("http://localhost:3000/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE MY ACCOUNT" }),
      })
    );
    expect(deleteRes).toBeDefined();
    expect([401, 503]).toContain(deleteRes!.status);
  });
});
