import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchUsers, resolveOwnership, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllWorldActors", {
    title: "Get All World Actors",
    description: "LIVE CAMPAIGN DATA — use for questions about campaign characters. Lists all actors in the current campaign world with name, type (character/nemesis/rival/minion), and Foundry user ownership. Pass any name to getWorldActorDetails for full stats.",
    schema: j.object({}),
    execute: async () => {
      const [actors, userMap] = await Promise.all([
        fetchDocuments(null, "Actor") as Promise<Array<{ name: string; type: string; ownership: Record<string, number> }>>,
        fetchUsers(),
      ]);
      return JSON.stringify(
        actors
          .map(a => ({ name: a.name, type: a.type, ownership: resolveOwnership(a.ownership ?? {}, userMap) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
    },
  });

  worker.tool("getWorldActorDetails", {
    title: "Get World Actor Details",
    description: "LIVE CAMPAIGN DATA — use for questions about a specific campaign character. Returns the full stat block for any world actor: type, ownership, species, career, specializations, signature abilities, wounds, strain (nemeses and characters only), soak, defense, characteristics, skills, encumbrance, credits, XP (characters only), weapons, armor, gear, talents, abilities, force powers, and biography. Name must match as returned by getAllWorldActors.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Effect = { disabled: boolean; changes: Array<{ key: string; value: string; mode: number }> };
      type EmbeddedItem = { name: string; type: string; system: Record<string, unknown>; effects?: Effect[] };
      type WorldActor = {
        name: string;
        type: string;
        img: string;
        ownership: Record<string, number>;
        effects?: Effect[];
        system: {
          biography: string;
          species?: { value: string };
          stats: {
            wounds: { value?: number; max: number };
            strain?: { value?: number; max: number };
            soak: { value: number };
            defence: { melee: number; ranged: number };
            encumbrance?: { max: number };
            credits?: { value: number };
            forcePool?: { max: number };
          };
          characteristics: Record<string, { value: number }>;
          skills: Record<string, { rank: number; characteristic: string; groupskill?: boolean }>;
          experience?: { total: number; available: number };
          quantity?: { value: number };
          unit_wounds?: { value: number };
          general?: { features: string };
        };
        items: EmbeddedItem[];
      };

      const [actors, userMap] = await Promise.all([
        fetchDocuments(null, "Actor") as Promise<WorldActor[]>,
        fetchUsers(),
      ]);
      const match = actors.find(a => a.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Actor "${name}" not found in the world.` });

      const ownership = resolveOwnership(match.ownership ?? {}, userMap);
      const s = match.system;

      // Many stored values are base-only; active effects (ADD mode=2) from the actor
      // and all embedded items contribute the true derived totals.
      const allEffects = [
        ...(match.effects ?? []),
        ...match.items.flatMap(i => i.effects ?? []),
      ];
      const eff: Record<string, number> = {};
      for (const effect of allEffects) {
        if (effect.disabled) continue;
        for (const change of effect.changes ?? []) {
          if (change.mode === 2) {
            eff[change.key] = (eff[change.key] ?? 0) + Number(change.value);
          }
        }
      }
      const add = (key: string, base: number) => base + (eff[key] ?? 0);

      const characteristics: Record<string, number> = {};
      for (const [k, v] of Object.entries(s.characteristics)) {
        characteristics[k] = add(`system.characteristics.${k}.value`, v.value);
      }

      const isMinion = match.type === "minion";
      const skills = Object.entries(s.skills)
        .filter(([, sk]) => sk.rank > 0 || (isMinion && sk.groupskill))
        .map(([skillName, sk]) => ({
          name: skillName,
          rank: sk.rank,
          characteristic: sk.characteristic,
          ...(isMinion ? { groupSkill: sk.groupskill ?? false } : {}),
        }));

      const byType = (t: string) => match.items.filter(i => i.type === t);

      type EmbeddedModifier = { name: string; system: { description: string; rank: number } };
      type EmbeddedAttachment = { name: string; system: { description: string } };
      const mapQualities = (mods: EmbeddedModifier[]) =>
        mods.map(m => ({ name: m.name, description: m.system?.description ?? "", rank: m.system?.rank }));

      const weapons = byType("weapon").map(i => {
        const ws = i.system as {
          description: string;
          damage: { value: number };
          crit: { value: number };
          range: { value: string };
          skill: { value: string; useBrawn: boolean };
          characteristic: { value: string };
          encumbrance: { value: number };
          hardpoints: { value: number; current: number };
          price: { value: number };
          rarity: { value: number; isrestricted: boolean };
          equippable: { equipped: boolean };
          quantity: { value: number };
          itemattachment: EmbeddedAttachment[];
          itemmodifier: EmbeddedModifier[];
        };
        return {
          name: i.name,
          description: ws.description ?? "",
          damage: ws.damage?.value,
          crit: ws.crit?.value,
          range: ws.range?.value,
          skill: ws.skill?.value,
          useBrawn: ws.skill?.useBrawn ?? false,
          characteristic: ws.characteristic?.value || null,
          encumbrance: ws.encumbrance?.value,
          hardpoints: { total: ws.hardpoints?.value, remaining: ws.hardpoints?.current },
          price: ws.price?.value,
          rarity: ws.rarity?.value,
          restricted: ws.rarity?.isrestricted ?? false,
          equipped: ws.equippable?.equipped ?? false,
          quantity: ws.quantity?.value ?? 1,
          attachments: (ws.itemattachment ?? []).map(a => ({ name: a.name, description: a.system?.description ?? "" })),
          qualities: mapQualities(ws.itemmodifier ?? []),
        };
      });

      const armor = byType("armour").map(i => {
        const as_ = i.system as {
          description: string;
          defence: { value: number };
          soak: { value: number };
          encumbrance: { value: number };
          hardpoints: { value: number; current: number };
          price: { value: number };
          rarity: { value: number; isrestricted: boolean };
          equippable: { equipped: boolean };
          quantity: { value: number };
          itemattachment: EmbeddedAttachment[];
          itemmodifier: EmbeddedModifier[];
        };
        return {
          name: i.name,
          description: as_.description ?? "",
          defense: as_.defence?.value,
          soak: as_.soak?.value,
          encumbrance: as_.encumbrance?.value,
          hardpoints: { total: as_.hardpoints?.value, remaining: as_.hardpoints?.current },
          price: as_.price?.value,
          rarity: as_.rarity?.value,
          restricted: as_.rarity?.isrestricted ?? false,
          equipped: as_.equippable?.equipped ?? false,
          quantity: as_.quantity?.value ?? 1,
          attachments: (as_.itemattachment ?? []).map(a => ({ name: a.name, description: a.system?.description ?? "" })),
          qualities: mapQualities(as_.itemmodifier ?? []),
        };
      });

      const gear = byType("gear").map(i => {
        const gs = i.system as {
          description: string;
          encumbrance: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted: boolean };
          quantity: { value: number };
        };
        return {
          name: i.name,
          description: gs.description ?? "",
          encumbrance: gs.encumbrance?.value,
          price: gs.price?.value,
          rarity: gs.rarity?.value,
          restricted: gs.rarity?.isrestricted ?? false,
          quantity: gs.quantity?.value ?? 1,
        };
      });

      const talents = byType("talent").map(i => ({
        name: i.name,
        description: (i.system.description as string) ?? "",
        activation: (i.system.activation as { value: string })?.value,
        ranked: (i.system.ranks as { ranked: boolean })?.ranked ?? false,
        ranks: (i.system.ranks as { current: number })?.current ?? 1,
        isForceTalent: (i.system.isForceTalent as boolean) ?? false,
        isConflictTalent: (i.system.isConflictTalent as boolean) ?? false,
      }));
      const abilities = byType("ability").map(i => ({ name: i.name, description: (i.system.description as string) ?? "" }));

      const speciesItem = byType("species")[0];
      const species = speciesItem?.name ?? s.species?.value;

      const careerItem = byType("career")[0];
      const career = careerItem ? {
        name: careerItem.name,
        careerSkills: Object.values((careerItem.system.careerSkills as Record<string, string>) ?? {}).filter(s => s !== "(none)"),
      } : undefined;

      const specializations = byType("specialization").map(i => ({
        name: i.name,
        universal: (i.system.universal as boolean) ?? false,
        talents: Object.values((i.system.talents as Record<string, { name: string; description: string; activation: string; isRanked: boolean; cost: string; islearned: boolean }>) ?? {})
          .map(t => ({ name: t.name, description: t.description, activation: t.activation, ranked: t.isRanked, cost: t.cost, purchased: t.islearned })),
      }));

      const signatureAbilities = byType("signatureability").map(i => ({
        name: i.name,
        description: (i.system.description as string) ?? "",
        baseXPCost: i.system.base_cost as string | undefined,
        upgrades: Object.values((i.system.upgrades as Record<string, { name: string; description: string; visible: boolean; islearned: boolean; cost: string }>) ?? {})
          .filter(u => u.visible)
          .map(u => ({ name: u.name, description: u.description, cost: u.cost, purchased: u.islearned })),
      }));

      const forcePowers = byType("forcepower").map(i => ({
        name: i.name,
        description: (i.system.description as string) ?? "",
        requiredForceRating: i.system.required_force_rating as string | undefined,
        baseXPCost: i.system.base_cost as string | undefined,
        upgrades: Object.values((i.system.upgrades as Record<string, { name: string; description: string; visible: boolean; islearned: boolean; cost: string }>) ?? {})
          .filter(u => u.visible)
          .map(u => ({ name: u.name, description: u.description, cost: u.cost, purchased: u.islearned })),
      }));

      return JSON.stringify({
        name: match.name,
        type: match.type,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        ownership,
        ...(species ? { species } : {}),
        ...(career ? { career } : {}),
        ...(specializations.length ? { specializations } : {}),
        ...(signatureAbilities.length ? { signatureAbilities } : {}),
        ...(isMinion
          ? { quantity: s.quantity?.value, woundThreshold: s.unit_wounds?.value }
          : {
              wounds: { current: s.stats.wounds.value, max: add("system.stats.wounds.max", s.stats.wounds.max) },
              ...(s.stats.strain ? { strain: { current: s.stats.strain.value, max: add("system.stats.strain.max", s.stats.strain.max) } } : {}),
            }),
        soak: add("system.stats.soak.value", s.stats.soak.value),
        defense: { melee: s.stats.defence.melee, ranged: s.stats.defence.ranged },
        characteristics,
        skills,
        ...(s.stats.encumbrance ? { encumbrance: add("system.stats.encumbrance.max", s.stats.encumbrance.max) } : {}),
        ...(s.stats.credits ? { credits: s.stats.credits.value } : {}),
        ...((s.stats.forcePool?.max || eff["system.stats.forcePool.max"]) ? { forceRating: add("system.stats.forcePool.max", s.stats.forcePool?.max ?? 0) } : {}),
        ...(s.experience ? { experience: { total: s.experience.total, available: s.experience.available } } : {}),
        weapons,
        armor,
        gear,
        talents,
        abilities,
        ...(forcePowers.length ? { forcePowers } : {}),
        ...(s.general ? { notableFeatures: s.general.features } : {}),
        biography: s.biography,
        ...(() => {
          const crits = byType("criticalinjury").map(i => ({
            name: i.name,
            severity: (i.system.severity as number) ?? null,
            description: (i.system.description as string) ?? "",
          }));
          return crits.length ? { criticalInjuries: crits } : {};
        })(),
      });
    },
  });
}
