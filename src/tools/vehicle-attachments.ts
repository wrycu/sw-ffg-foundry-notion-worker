import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllVehicleAttachments", {
    title: "Get All Vehicle Attachments",
    description: "Lists all vehicle attachments available in the game rules (compendium reference). Returns names alphabetically — pass any name to getVehicleAttachmentDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudevehicleattachments") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getVehicleAttachmentDetails", {
    title: "Get Vehicle Attachment Details",
    description: "Returns game-rules data for a vehicle attachment: description, encumbrance, rarity, price, hardpoints required, restricted status, and image. Pass a name exactly as returned by getAllVehicleAttachments.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type VehicleAttachmentItem = {
        name: string;
        img: string;
        system: {
          description: string;
          encumbrance: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted?: boolean };
          hardpoints: { value: number };
        };
      };
      const items = await fetchDocuments("world.oggdudevehicleattachments") as VehicleAttachmentItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Vehicle attachment "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: match.system.description,
        encumbrance: match.system.encumbrance.value,
        price: match.system.price.value,
        rarity: match.system.rarity.value,
        restricted: match.system.rarity.isrestricted ?? false,
        hardpoints: match.system.hardpoints.value,
      });
    },
  });
}
