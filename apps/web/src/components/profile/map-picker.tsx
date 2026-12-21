"use client";

import { useEffect, useState } from "react";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";

export interface MapPoint {
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface MapFocus {
  latitude: number;
  longitude: number;
  zoom?: number;
  token: number;
}

const pinIcon = L.divIcon({
  className: "",
  html: '<div class="rentlens-pin"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function FocusController({ focus }: { focus: MapFocus | null }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.latitude, focus.longitude], focus.zoom ?? 11, { duration: 0.9 });
  }, [focus, map]);
  return null;
}

export default function MapPicker({
  value,
  onChange,
  focus,
}: {
  value: MapPoint | null;
  onChange: (point: MapPoint) => void;
  focus: MapFocus | null;
}) {
  // Capture the starting view once; later pin updates should not reset the map.
  const [initialView] = useState(() => ({
    center: (value ? [value.latitude, value.longitude] : [-29.0, 24.8]) as [number, number],
    zoom: value ? 10 : 5,
  }));

  return (
    <div className="relative h-[330px] w-full overflow-hidden rounded-2xl border border-line">
      <MapContainer
        center={initialView.center}
        zoom={initialView.zoom}
        scrollWheelZoom
        className="h-full w-full"
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler
          onPick={(latitude, longitude) => onChange({ latitude, longitude, radiusKm: value?.radiusKm ?? 10 })}
        />
        <FocusController focus={focus} />
        {value ? (
          <>
            <Marker position={[value.latitude, value.longitude]} icon={pinIcon} />
            <Circle
              center={[value.latitude, value.longitude]}
              radius={value.radiusKm * 1000}
              pathOptions={{ color: "#123a2c", weight: 2, fillColor: "#2e6b54", fillOpacity: 0.16 }}
            />
          </>
        ) : null}
      </MapContainer>
      {!value ? (
        <div className="pointer-events-none absolute left-1/2 top-4 z-[400] -translate-x-1/2 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs font-semibold text-ink shadow-card">
          Click anywhere on the map to drop a pin
        </div>
      ) : null}
    </div>
  );
}
