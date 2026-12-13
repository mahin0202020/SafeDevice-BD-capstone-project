"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

export type Station = { id: string; name: string; lat: number; lon: number; km: number; phone?: string };
type Origin = { lat: number; lon: number };

function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points as LatLngBoundsExpression, { padding: [36, 36], maxZoom: 15 });
    else if (points.length === 1) map.setView(points[0], 14);
  }, [map, points]);
  return null;
}

export default function StationMapInner({ origin, stations }: { origin: Origin; stations: Station[] }) {
  const points = useMemo<[number, number][]>(() => [[origin.lat, origin.lon], ...stations.map((s) => [s.lat, s.lon] as [number, number])], [origin, stations]);
  return (
    <MapContainer center={[origin.lat, origin.lon]} zoom={13} scrollWheelZoom={false} className="h-80 w-full rounded-lg border border-navy/15">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit points={points} />
      <CircleMarker center={[origin.lat, origin.lon]} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#13315C", fillOpacity: 1 }}><Popup>You are here</Popup></CircleMarker>
      {stations.map((s, i) => (
        <CircleMarker key={s.id} center={[s.lat, s.lon]} radius={i === 0 ? 12 : 8} pathOptions={{ color: "#fff", weight: 3, fillColor: i === 0 ? "#B3261E" : "#1F7A4D", fillOpacity: 1 }}>
          <Popup><strong>{s.name}</strong><br />{s.km.toFixed(1)} km away{s.phone ? <><br />{s.phone}</> : null}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
