import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import worldTopoJSON from '../../data/world-topo.json';

// Simplifying the map left some islands with no width, or nearly none. At some
// angles d3 clips those inside out and fills the whole globe with their colour
// for a frame, which shows as a flicker. They are too small to see: drop them.
const visible = (polygon: number[][][]) => {
  const corners = new Set(polygon[0].map(String)).size;
  return corners > 3 || (corners === 3 && geoArea({ type: 'Polygon', coordinates: polygon }) > 2e-5);
};

const world: any = feature(worldTopoJSON as any, (worldTopoJSON as any).objects.countries);

export const countries: any[] = world.features.map((f: any) => {
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  return { ...f, geometry: { type: 'MultiPolygon', coordinates: polygons.filter(visible) } };
});
