import fs from 'node:fs'
import path from 'node:path'

const BBOX = '39.508,-0.425,39.517,-0.414'
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'
const OUTPUT_PATH = path.resolve('scripts/osm-burjassot-seed.json')

const query = `
[out:json][timeout:30];
(
  way["building"](${BBOX});
  relation["building"](${BBOX});
  way["highway"](${BBOX});
  way["leisure"="park"](${BBOX});
  way["landuse"](${BBOX});
  way["amenity"="parking"](${BBOX});
);
out body;
>;
out skel qt;
`.trim()

async function main() {
  console.log(`Fetching OSM data for bbox ${BBOX} from Overpass API...`)
  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'User-Agent': 'CampusVirtualUV/0.1 (educational-3d-campus)',
    },
    body: `data=${encodeURIComponent(query)}`,
  })

  if (!res.ok) {
    throw new Error(`Overpass API returned HTTP ${res.status}: ${res.statusText}`)
  }

  const data = await res.json()
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true })
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(data))
  console.log(`Saved ${data.elements?.length ?? 0} OSM elements to ${OUTPUT_PATH}`)
}

main().catch((err) => {
  console.error('Failed to fetch OSM data:', err)
  process.exit(1)
})
