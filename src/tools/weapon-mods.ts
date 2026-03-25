import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchModDetails, type ModItem, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllWeaponMods", {
    title: "Get All Weapon Mods",
    description: "Lists all weapon mods available in the game rules (compendium reference). Returns names alphabetically — pass any name to getWeaponModDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudeweaponmods") as ModItem[];
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getWeaponModDetails", {
    title: "Get Weapon Mod Details",
    description: "Returns game-rules data for a weapon mod: description, type, and rank. Pass a name exactly as returned by getAllWeaponMods.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => fetchModDetails("world.oggdudeweaponmods", name),
  });
}
