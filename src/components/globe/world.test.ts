import { describe, expect, it } from 'vitest'
import { geoOrthographic, geoPath } from 'd3-geo'
import { countries } from './world'

describe('globe shapes', () => {
  it('never fills the whole globe with one country, at any angle', () => {
    const projection = geoOrthographic().scale(195).translate([200, 200]).clipAngle(90).precision(0.5)
    const path = geoPath(projection)
    const disc = Math.PI * 195 * 195
    const bad = new Set<string>()
    const check = (lon: number, lat: number) => {
      projection.rotate([lon, lat, 0])
      for (const f of countries) if (path.area(f) / disc > 0.6) bad.add(f.properties.CNTR_ID)
    }
    for (let lon = -180; lon < 180; lon += 6) for (let lat = -60; lat <= 60; lat += 12) check(lon, lat)
    // Angles where the unfiltered map did: near Mauritania and elsewhere.
    for (let lon = 5; lon <= 15; lon++) for (let lat = -25; lat <= -15; lat++) check(lon, lat)
    for (const [lon, lat] of [[-177, -40], [-84, 32], [-30, 28], [69, 20], [150, 0]]) check(lon, lat)
    expect([...bad]).toEqual([])
  }, 60_000)
})
