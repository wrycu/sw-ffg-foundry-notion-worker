import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllSignatureAbilities", {
    title: "Get All Signature Abilities",
    description: "Lists all signature abilities available in the game rules (compendium reference). Returns names alphabetically — pass any name to getSignatureAbilityDetails.",
    schema: j.object({}),
    execute: async () => {
      const abilities = await fetchDocuments("world.oggdudesignatureabilities") as Array<{ name: string }>;
      return JSON.stringify(abilities.map(a => a.name).sort());
    },
  });

  worker.tool("getSignatureAbilityDetails", {
    title: "Get Signature Ability Details",
    description: "Returns game-rules data for a signature ability: description, base XP cost, and all upgrades with name and description. Pass a name exactly as returned by getAllSignatureAbilities.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Upgrade = { name: string; description: string; visible: boolean };
      type SignatureAbilityItem = {
        name: string;
        system: {
          description: string;
          base_cost: string;
          upgrades: Record<string, Upgrade>;
        };
      };
      const abilities = await fetchDocuments("world.oggdudesignatureabilities") as SignatureAbilityItem[];
      const match = abilities.find(a => a.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Signature ability "${name}" not found.` });
      const upgrades = Object.values(match.system.upgrades ?? {})
        .filter(u => u.visible)
        .map(u => ({ name: u.name, description: u.description }));
      return JSON.stringify({
        name: match.name,
        description: match.system.description,
        baseXPCost: match.system.base_cost,
        upgrades,
      });
    },
  });
}
