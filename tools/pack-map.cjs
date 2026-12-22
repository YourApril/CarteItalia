// Maintainer tool only. Run from the repository root after changing any GeoJSON file.
const fs = require("node:fs");
const { topology } = require("topojson-server");
const { execFileSync } = require("node:child_process");

const year = process.argv.find((arg) => arg.startsWith("--year="))?.split("=")[1] ?? "1454";
if (!["1454", "1529"].includes(year)) throw Error(`Unknown atlas year: ${year}`);
const dir = `data/${year}`;
const read = (name) =>
  JSON.parse(fs.readFileSync(`${dir}/${name}.geojson`, "utf8"));
const { features, land } = JSON.parse(
  execFileSync("python3", ["tools/political-water.py", dir], { maxBuffer: 4 * 1024 * 1024 }),
);
// Embed the profiles in both loading paths so opening a popup needs no fetch.
const profiles = JSON.parse(fs.readFileSync(`${dir}/profiles.json`, "utf8"));
for (const { properties } of features) {
  if (!properties.region) continue;
  const profile = profiles[properties.region];
  if (!profile) throw Error(`Missing profile for ${properties.region}`);
  properties.profile = profile;
}
const atlas = topology(
  {
    regions: { type: "FeatureCollection", features },
    supported: read("supported"),
    land,
  },
  3300001,
);
const output = JSON.stringify(atlas) + "\n";
const path = `${dir}/atlas.topojson`;
if (process.argv.includes("--check")) {
  if (output !== fs.readFileSync(path, "utf8")) throw new Error("Stale atlas");
} else {
  fs.writeFileSync(path, output);
}

// A precompressed bundle avoids a second request and works on plain static hosts.
const { gzipSync, gunzipSync } = require("node:zlib");
const bundle = gzipSync(JSON.stringify([atlas, read("cities")]), { level: 9 });
const gzipPath = `${dir}/map.gz`;
if (process.argv.includes("--check")) {
  if (!gunzipSync(bundle).equals(gunzipSync(fs.readFileSync(gzipPath))))
    throw new Error("Stale map bundle");
} else {
  fs.writeFileSync(gzipPath, bundle);
}
