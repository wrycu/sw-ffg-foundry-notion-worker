import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchModDetails, type ModItem, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllArmorMods", {
    title: "Get All Armor Mods",
    description: "Lists all armor mods available in the game rules (compendium reference). Returns names alphabetically — pass any name to getArmorModDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudearmormods") as ModItem[];
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getArmorModDetails", {
    title: "Get Armor Mod Details",
    description: "Returns game-rules data for an armor mod: description, type, and rank. Pass a name exactly as returned by getAllArmorMods.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => fetchModDetails("world.oggdudearmormods", name),
  });
}
