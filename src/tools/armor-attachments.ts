import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchAttachmentDetails, type AttachmentItem, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllArmorAttachments", {
    title: "Get All Armor Attachments",
    description: "Lists all armor attachments available in the game rules (compendium reference). Returns names alphabetically — pass any name to getArmorAttachmentDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudearmorattachments") as AttachmentItem[];
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getArmorAttachmentDetails", {
    title: "Get Armor Attachment Details",
    description: "Returns game-rules data for an armor attachment: description, type, hardpoints cost, price, rarity, restricted status, qualities, and image. Pass a name exactly as returned by getAllArmorAttachments.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => fetchAttachmentDetails("world.oggdudearmorattachments", name),
  });
}
