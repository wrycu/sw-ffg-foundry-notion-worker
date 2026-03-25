# Star Wars FFG Foundry Notion Worker

A [Notion worker](https://developers.notion.com/docs/workers) that gives your Notion agents access to your FoundryVTT v13 or above running the FFG Star Wars system. Ask your agent about items, actors, or journals! All doing live retrievals from your Foundry world.

<img src=".github/demo.gif" alt="Jocasta Nu Demo — a Star Wars FFG librarian agent in Notion" width="500">

## Tools

| Tool | Description | Example queries |
|------|-------------|-----------------|
| **getAllSpecies** / **getSpeciesDetails** | Starting characteristics, XP, species abilities and talents | "What are the starting stats for a Twi'lek?", "List all species" |
| **getAllCareers** / **getCareerDetails** | Career skills, available specializations, signature abilities | "What career skills does a Smuggler get?", "What specs are in Bounty Hunter?" |
| **getAllSpecializations** / **getSpecializationDetails** | Talent trees, bonus career skills, universal specs | "Show me the Assassin talent tree", "What are the Ataru Striker upgrades?" |
| **getAllTalents** / **getTalentDetails** | Talent descriptions, activation type, ranked status, Force/conflict flags | "What does Toughened do?", "Is Quick Strike ranked?" |
| **getAllForcePowers** / **getForcePowerDetails** | Force power trees with upgrade names and descriptions | "What upgrades are available for Move?", "What Force rating does Foresee require?" |
| **getAllSignatureAbilities** / **getSignatureAbilityDetails** | Signature ability trees and upgrade costs | "What does Unmatched Initiative do?", "List signature ability upgrades for Dedication" |
| **getAllWeapons** / **getWeaponDetails** | Damage, crit, range, skill, qualities, attachments, price | "Stats for a Disruptor Rifle", "What qualities does a Vibrosword have?" |
| **getAllArmor** / **getArmorDetails** | Defense, soak, encumbrance, hardpoints, qualities | "What soak does Laminate Armor give?", "List all armor" |
| **getAllGear** / **getGearDetails** | Encumbrance, price, rarity, restricted status | "How much does a Medpac cost?", "What's the encumbrance of a Backpack?" |
| **getAllWeaponAttachments** / **getWeaponAttachmentDetails** | Hardpoints cost, qualities granted, price | "What does a Telescopic Optical Sight add?", "List weapon attachments" |
| **getAllArmorAttachments** / **getArmorAttachmentDetails** | Hardpoints cost, qualities granted, price | "What does Cortosis Weave do?", "List armor attachments" |
| **getAllGenericAttachments** / **getGenericAttachmentDetails** | Generic attachments usable on multiple item types | "What attachments can go on any item?" |
| **getAllWeaponMods** / **getWeaponModDetails** | Weapon mod descriptions, type, rank | "What does an Energy Weapon mod do?" |
| **getAllArmorMods** / **getArmorModDetails** | Armor mod descriptions, type, rank | "List all armor mods" |
| **getAllGenericMods** / **getGenericModDetails** | Generic mod descriptions, type, rank | "What generic mods are available?" |
| **getAllItemQualities** / **getItemQualityDetails** | Full mechanical description of weapon/armor qualities, active vs passive, ranked | "What does Vicious do?", "Is Blast ranked?", "Explain Pierce" |
| **getAllVehicles** / **getVehicleDetails** | Full vehicle stat blocks: silhouette, speed, handling, HT/SS thresholds, armor, defense, shields, hyperdrive | "Stats for a YT-1300?", "What's the silhouette of a TIE Fighter?" |
| **getAllVehicleWeapons** / **getVehicleWeaponDetails** | Vehicle weapon stats, firing arc, range, skill | "What damage does a Laser Cannon deal?", "What's the firing arc?" |
| **getAllVehicleAttachments** / **getVehicleAttachmentDetails** | Vehicle attachment hardpoints, price, description | "What does a Hyperdrive Generator attachment do?" |
| **getAllVehicleMods** / **getVehicleModDetails** | Vehicle mod descriptions, hardpoints, price | "List all vehicle mods" |
| **getAllNemeses** / **getNemesisDetails** | Reference stat blocks for nemesis NPCs: wounds, strain, skills, equipment, talents | "What are the stats for an Inquisitor?", "What talents does a Crime Lord have?" |
| **getAllRivals** / **getRivalDetails** | Reference stat blocks for rival NPCs: wounds, skills, equipment | "Stats for a Stormtrooper Sergeant", "What weapons does a Hired Gun carry?" |
| **getAllMinions** / **getMinionDetails** | Reference stat blocks for minion groups: wound threshold, group skills | "Stats for Stormtroopers", "What are the group skills for Pirates?" |
| **getAllBackgrounds** / **getBackgroundDetails** | Character background descriptions and types | "What is the Colonist background?", "List all backgrounds" |
| **getAllMotivations** / **getMotivationDetails** | Character motivation descriptions and types | "What motivations are available?", "Describe the Ambition motivation" |
| **getAllObligations** / **getObligationDetails** | Obligation types, magnitude, descriptions (Edge of the Empire) | "What is the Debt obligation?", "List all obligations" |
| **getAllDuties** / **getDutyDetails** | Duty types and descriptions (Age of Rebellion) | "What is Combat Victory duty?", "List all duties" |
| **getAllMorality** / **getMoralityDetails** | Morality strength/weakness pairs (Force and Destiny) | "What is the Compassion morality?", "What's the weakness paired with Courage?" |
| **getAllCriticalInjuries** / **getCriticalInjuryDetails** | Critical injury severity, effect, and healing threshold | "What does Blinded do?", "What's the healing threshold for a Crippled injury?" |
| **getAllUsers** | Foundry user IDs and names for resolving ownership | "Who owns which characters?", "What's the user ID for Tim?" |
| **getAllWorldActors** / **getWorldActorDetails** | Live character sheets: stats, skills, XP, equipment, force powers, critical injuries | "What are Kira's current wound levels?", "What force powers does Zev have?" |
| **getAllWorldItems** / **getWorldItemDetails** | Standalone items in the world item directory with ownership | "What items are in the world directory?", "Who owns the Darksaber?" |
| **getAllJournals** / **getJournalDetails** | Campaign journal entries: GM notes, session recaps, lore | "What happened in last session?", "Show me the lore on Nar Shaddaa" |

## Getting started

Requires **Node >= 22** and the [`ntn` CLI](https://developers.notion.com/docs/workers).

```sh
npm i -g ntn
npm install
ntn login
```

Create a GM in Foundry and note their user ID. Create a `.env` and populate it using the example file. Deploy with `ntn workers deploy`, then attach the worker to a Notion agent in your workspace.

## Project structure

```
src/
  index.ts          # Worker entry point, registers all tools
  api.ts            # D&D 5e API client and helpers
  tools/            # One file per tool (spell.ts, monster.ts, class.ts, etc.)
```

## Credits

[FoundryVTT](https://foundryvtt.com) | Built with the [Notion Workers SDK](https://developers.notion.com/docs/workers) | [GPLv3](LICENSE) | Based on the [similar worker for D&D 5E by Britton Hayes](https://github.com/brittonhayes/notion-workers-dnd5e)