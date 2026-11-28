const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const sourcePath = path.join(__dirname, "..", "src", "data", "ecosystem.ts");
const source = fs.readFileSync(sourcePath, "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = { exports: {} };
new Function("exports", "module", compiled)(loaded.exports, loaded);
const { REGIONS, allConcepts, findConcept, findConceptTrail } = loaded.exports;

assert.ok(Array.isArray(REGIONS) && REGIONS.length > 0, "At least one region must exist");
const regionIds = REGIONS.map(region => region.id);
assert.equal(new Set(regionIds).size, regionIds.length, "Region IDs must be unique");

const seenConceptIds = new Set();
const conceptRegions = new Map();
let conceptCount = 0;
const visit = (region, concepts, ancestors = []) => {
  assert.ok(Array.isArray(concepts), "Every concept must have a children array");
  for (const item of concepts) {
    conceptCount += 1;
    assert.ok(item.id && item.label && item.description, "Concepts need IDs, labels, and descriptions");
    assert.ok(!seenConceptIds.has(item.id), `Duplicate concept ID: ${item.id}`);
    seenConceptIds.add(item.id);
    conceptRegions.set(item.id, region.id);
    const trail = findConceptTrail(region, item.id);
    assert.ok(trail, `Missing ancestry trail for ${item.id}`);
    assert.equal(trail[trail.length - 1].id, item.id, `Trail must end at ${item.id}`);
    assert.equal(trail.length, ancestors.length + 1, `Unexpected ancestry depth for ${item.id}`);
    assert.deepEqual(trail.map(entry => entry.id), [...ancestors.map(entry => entry.id), item.id], `Incorrect ancestry path for ${item.id}`);
    assert.equal(findConcept(region, item.id)?.id, item.id, `Lookup failed for ${item.id}`);
    visit(region, item.children, [...ancestors, item]);
  }
};

for (const region of REGIONS) {
  assert.ok(region.label && region.subtitle && region.description, `Region ${region.id} needs descriptive content`);
  assert.ok(["mind", "world", "creation", "identity", "knowledge"].includes(region.form), `Unknown visual form for ${region.id}`);
  assert.match(region.color, /^#[0-9A-Fa-f]{6}$/, `Invalid region color for ${region.id}`);
  assert.equal(new Set(region.connections).size, region.connections.length, `Duplicate connections in ${region.id}`);
  assert.ok(!region.connections.includes(region.id), `Region ${region.id} cannot connect to itself`);
  for (const connectedId of region.connections) {
    const connected = REGIONS.find(candidate => candidate.id === connectedId);
    assert.ok(connected, `Unknown connection ${connectedId} from ${region.id}`);
    assert.ok(connected.connections.includes(region.id), `Connection ${region.id} ↔ ${connectedId} must be reciprocal`);
  }
  visit(region, region.concepts);
}

const index = allConcepts();
assert.equal(index.length, conceptCount, "Search index must include every concept exactly once");
assert.ok(conceptCount >= REGIONS.length * 3, "Each region should contain a useful starting structure");
assert.equal(new Set(index.map(item => item.id)).size, index.length, "Search index IDs must be unique");
for (const item of index) {
  assert.ok(regionIds.includes(item.regionId), `Unknown search-index region for ${item.id}`);
  assert.equal(conceptRegions.get(item.id), item.regionId, `Incorrect region assigned to ${item.id}`);
}

console.log(`Ecosystem integrity passed: ${REGIONS.length} regions, ${conceptCount} concepts, ${index.length} indexed entries.`);
