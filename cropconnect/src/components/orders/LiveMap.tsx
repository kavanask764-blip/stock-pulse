"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const markerIcon = L.divIcon({
  className: "",
  html: `<span style="display:flex;height:30px;width:30px;align-items:center;justify-content:center;border-radius:9999px;background:#174D2B;box-shadow:0 0 0 6px rgba(35,139,69,0.22);border:3px solid #fff"><span style="height:9px;width:9px;border-radius:9999px;background:#F4C542"></span></span>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

export function LiveMap({
  lat,
  lng,
  accuracy,
  label
}: {
  lat: number;
  lng: number;
  accuracy?: number | null;
  label?: string | null;
}) {
  return (
    <div className="h-72 w-full overflow-hidden rounded-2xl border border-forest/10 sm:h-80">
      <MapContainer
        center={[lat, lng]}
        zoom={13}
        scrollWheelZoom={false}
        className="h-full w-full"
        aria-label="Live farmer location map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter lat={lat} lng={lng} />
        <Marker position={[lat, lng]} icon={markerIcon}>
          <Popup>
            <strong>{label || "Shared location"}</strong>
            <br />
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </Popup>
        </Marker>
        {accuracy ? (
          <Circle
            center={[lat, lng]}
            radius={Math.min(Math.max(accuracy, 10), 2000)}
            pathOptions={{ color: "#238B45", fillColor: "#238B45", fillOpacity: 0.1, weight: 1 }}
          />
        ) : null}
      </MapContainer>
    </div>
  );
}
