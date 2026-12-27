/**
 * npm run godot:data — regenerate godot/data/*.json from the TypeScript source of truth
 * (skill DAG, regions, content, story copy). Run it after changing any of those; the
 * vitest drift guards (scripts/godot-data.test.ts, scripts/godot-lands.test.ts, scripts/godot-activities.test.ts, scripts/godot-rules.test.ts, scripts/godot-names.test.ts) fail until
 * the committed files match.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildActivitiesExport } from "./godot-activities";
import { buildGodotData, serializeGodotData } from "./godot-data";
import { buildLandsExport } from "./godot-lands";
import { buildNamesExport } from "./godot-names";
import { buildPlaceRowsExport, buildRuleCasesExport, buildRulesExport, buildWarmupExport } from "./godot-rules";

const outputDirectory = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data");
mkdirSync(outputDirectory, { recursive: true });

for (const [fileName, data] of Object.entries({
  ...buildGodotData(),
  "lands.json": buildLandsExport(),
  "activities.json": buildActivitiesExport(),
  "rules.json": buildRulesExport(),
  "warmup.json": buildWarmupExport(),
  "rule_cases.json": buildRuleCasesExport(),
  "names.json": buildNamesExport(),
})) {
  const text = serializeGodotData(data);
  writeFileSync(join(outputDirectory, fileName), text, "utf8");
  console.log(`godot:data wrote godot/data/${fileName} (${text.length} bytes)`);
}

// The web's slim place rows (levels and thinking lines), beside the table they come from.
const placeRows = join(dirname(fileURLToPath(import.meta.url)), "..", "story", "activities", "placeRows.json");
writeFileSync(placeRows, serializeGodotData(buildPlaceRowsExport()), "utf8");
console.log("godot:data wrote story/activities/placeRows.json");
