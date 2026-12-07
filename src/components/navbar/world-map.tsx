// src/components/WorldMap.tsx
import { select } from 'd3-selection';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { useEffect, useRef } from 'react';
import worldTopoJSON from '../../data/world-topo.json'; // your TopoJSON file

export function WorldMap({ correctCodes }: { correctCodes: string[] }) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        const svg = select(svgRef.current);
        const container = containerRef.current;

        // --- Helper render function ---
        function render() {
            const { width, height } = container.getBoundingClientRect();
            if (width === 0 || height === 0) return;
            svg.selectAll('*').remove();

            // Convert TopoJSON → GeoJSON
            const worldGeoJSON: any = feature(
                worldTopoJSON as any,
                (worldTopoJSON as any).objects.CNTR_RG_60M_2024_4326
            );

            // 🧊 Remove Antarctica (ISO = "AQ")
            worldGeoJSON.features = worldGeoJSON.features.filter(
                (f: any) => f.id !== 'AQ' && f.properties.ISO3_CODE !== 'ATA'
            );

            const projection = geoNaturalEarth1()
                .scale(width/5) // increase this value to zoom in
                .translate([width / 2, height / 1.6]); // center the map
 
            const path = geoPath(projection);

            // Correctly guessed countries
            const normalizeCode = (code: string) => {
                const normalized = code?.toUpperCase();
                return normalized === 'GR' ? 'EL' : normalized === 'UK' ? 'GB' : normalized;
            };
            const correct = new Set(correctCodes.map(normalizeCode));

            const fillColor = (iso: string) => {
                return correct.has(normalizeCode(iso)) ? '#4caf50' : '#e0e0e0';
            };

            svg
                .attr('viewBox', `0 0 ${width} ${height}`)
                .attr('preserveAspectRatio', 'xMidYMid meet');


            const countries = svg
                .selectAll<SVGPathElement, any>('path.country')
                .data(worldGeoJSON.features)
                .join('path')
                .attr('class', 'country')
                .attr('d', (d: any) => path(d) as string)
                .attr('fill', (d: any) => fillColor(d.id || d.properties.ISO_A3 || d.properties.iso_a3));

            countries.append('title')
                .text((d: any) => d.properties.NAME_ENGL || d.properties.CNTR_NAME);

        }

        // --- Initial render ---
        render();

        // --- Observe container resize ---
        const observer = new ResizeObserver(() => render());
        observer.observe(container);

        return () => observer.disconnect();
    }, [correctCodes]);

    return (
        <div
            ref={containerRef}
            style={{
                width: '100%',
                aspectRatio: '2 / 1', // maintain good proportions
                position: 'relative',
            }}
        >
            <svg ref={svgRef} aria-hidden="true" focusable="false" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        </div>
    );
}
