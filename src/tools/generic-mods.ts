import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchModDetails, type ModItem, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllGenericMods", {
    title: "Get All Generic Mods",
    description: "Lists all generic mods available in the game rules (compendium reference). Returns names alphabetically — pass any name to getGenericModDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudegenericmods") as ModItem[];
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getGenericModDetails", {
    title: "Get Generic Mod Details",
    description: "Returns game-rules data for a generic mod: description, type, and rank. Pass a name exactly as returned by getAllGenericMods.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => fetchModDetails("world.oggdudegenericmods", name),
  });
}
