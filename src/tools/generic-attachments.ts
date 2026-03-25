import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchAttachmentDetails, type AttachmentItem, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllGenericAttachments", {
    title: "Get All Generic Attachments",
    description: "Lists all generic attachments available in the game rules (compendium reference). Returns names alphabetically — pass any name to getGenericAttachmentDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudegenericattachments") as AttachmentItem[];
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getGenericAttachmentDetails", {
    title: "Get Generic Attachment Details",
    description: "Returns game-rules data for a generic attachment: description, type, hardpoints cost, price, rarity, restricted status, qualities, and image. Pass a name exactly as returned by getAllGenericAttachments.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => fetchAttachmentDetails("world.oggdudegenericattachments", name),
  });
}
