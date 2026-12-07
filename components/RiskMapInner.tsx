"use client";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

export type RiskPoint = { name: string; district: string; lat: number; lon: number; count: number; tier: 0 | 1 | 2 };
const COLORS = ["#1F7A4D", "#D98E04", "#B3261E"];

export default function RiskMapInner({ points }: { points: RiskPoint[] }) {
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  const bounds: LatLngBoundsExpression | undefined = points.length > 1 ? [[Math.min(...lats), Math.min(...lons)], [Math.max(...lats), Math.max(...lons)]] : undefined;
  return (
    <MapContainer {...(bounds ? { bounds, boundsOptions: { padding: [40, 40] } } : { center: [23.8, 90.4], zoom: 10 })} scrollWheelZoom={false} className="h-96 w-full rounded-lg border border-navy/15">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {points.map((p) => (
        <CircleMarker key={`${p.district}-${p.name}`} center={[p.lat, p.lon]} radius={7 + Math.sqrt(p.count) * 4} pathOptions={{ color: "#fff", weight: 2, fillColor: COLORS[p.tier], fillOpacity: 0.75 }}>
          <Popup><strong>{p.name}</strong>, {p.district}<br />{p.count} report{p.count === 1 ? "" : "s"}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
