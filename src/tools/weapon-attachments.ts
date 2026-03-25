import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchAttachmentDetails, type AttachmentItem, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllWeaponAttachments", {
    title: "Get All Weapon Attachments",
    description: "Lists all weapon attachments available in the game rules (compendium reference). Returns names alphabetically — pass any name to getWeaponAttachmentDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudeweaponattachments") as AttachmentItem[];
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getWeaponAttachmentDetails", {
    title: "Get Weapon Attachment Details",
    description: "Returns game-rules data for a weapon attachment: description, type, hardpoints cost, price, rarity, restricted status, qualities, and image. Pass a name exactly as returned by getAllWeaponAttachments.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => fetchAttachmentDetails("world.oggdudeweaponattachments", name),
  });
}
