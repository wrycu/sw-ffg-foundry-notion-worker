import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllVehicles", {
    title: "Get All Vehicles",
    description: "Lists all vehicles and starships available in the game rules (compendium reference). Returns names alphabetically — pass any name to getVehicleDetails for full stats.",
    schema: j.object({}),
    execute: async () => {
      const vehicles = await fetchDocuments("world.oggdudevehicles", "Actor") as Array<{ name: string }>;
      return JSON.stringify(vehicles.map(v => v.name).sort());
    },
  });

  worker.tool("getVehicleDetails", {
    title: "Get Vehicle Details",
    description: "Returns game-rules stat block for a vehicle or starship: silhouette, speed, handling, hull trauma threshold, system strain threshold, armor, defense, shields, sensor range, crew, passenger capacity, encumbrance capacity, hyperdrive ratings, navicomputer, consumables, price, rarity, restricted status, weapons, description, and image. Pass a name exactly as returned by getAllVehicles.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type VehicleActor = {
        name: string;
        img: string;
        system: {
          description: string;
          silhouette: { value: number };
          speed: { value: number };
          handling: { value: number };
          stats: {
            hullTrauma: { max: number };
            systemStrain: { max: number };
            armour: { value: number };
            defence: { fore: number; aft: number; port: number; starboard: number };
            shields: { fore: number; aft: number; port: number; starboard: number };
          };
          sensor_range: { value: string };
          crew: string;
          passengers: { value: number };
          encumbrance: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted?: boolean };
          consumables: string;
          navicomputer: boolean;
          hyperdrive: { primary: string; backup: string };
        };
        items: Array<{ name: string; type: string; system: Record<string, unknown> }>;
      };
      const vehicles = await fetchDocuments("world.oggdudevehicles", "Actor") as VehicleActor[];
      const match = vehicles.find(v => v.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Vehicle "${name}" not found.` });

      const s = match.system;
      const weapons = match.items
        .filter(i => i.type === "vehicle-weapon" || i.type === "weapon")
        .map(i => {
          const ws = i.system as Record<string, { value: unknown }>;
          return {
            name: i.name,
            damage: (ws.damage as { value: number })?.value,
            crit: (ws.crit as { value: number })?.value,
            range: (ws.range as { value: string })?.value,
            skill: (ws.skill as { value: string })?.value,
            firingArc: Object.entries((ws.firingarc as Record<string, boolean>) ?? {})
              .filter(([, v]) => v).map(([k]) => k),
          };
        });

      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: s.description,
        silhouette: s.silhouette?.value,
        speed: s.speed?.value,
        handling: s.handling?.value,
        hullTraumaThreshold: s.stats?.hullTrauma?.max,
        systemStrainThreshold: s.stats?.systemStrain?.max,
        armor: s.stats?.armour?.value,
        defense: s.stats?.defence,
        shields: s.stats?.shields,
        sensorRange: s.sensor_range?.value,
        crew: s.crew,
        passengers: s.passengers?.value,
        encumbrance: s.encumbrance?.value,
        price: s.price?.value,
        rarity: s.rarity?.value,
        restricted: s.rarity?.isrestricted ?? false,
        consumables: s.consumables,
        navicomputer: s.navicomputer,
        hyperdrive: s.hyperdrive,
        weapons,
      });
    },
  });
}
