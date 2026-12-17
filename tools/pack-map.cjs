// Maintainer tool only. Run from the repository root after changing any GeoJSON file.
const fs = require("node:fs");
const { topology } = require("topojson-server");
const { mergeArcs } = require("topojson-client");

const dir = "data/1454";
const read = (name) =>
  JSON.parse(fs.readFileSync(`${dir}/${name}.geojson`, "utf8"));
const features = read("territories").features;
// Embed the profiles in both loading paths so opening a popup needs no fetch.
const profiles = JSON.parse(fs.readFileSync(`${dir}/profiles.json`, "utf8"));
for (const { properties } of features) {
  const profile = profiles[properties.region];
  if (!profile) throw Error(`Missing profile for ${properties.region}`);
  properties.profile = profile;
}
features.push({ type: "Feature", properties: {}, geometry: read("context") });
const atlas = topology(
  {
    regions: { type: "FeatureCollection", features },
    supported: read("supported"),
  },
  3300001,
);
const regions = atlas.objects.regions;
// Dissolve political boundaries without duplicating any coastline coordinates.
atlas.objects.land = mergeArcs(atlas, regions.geometries);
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
