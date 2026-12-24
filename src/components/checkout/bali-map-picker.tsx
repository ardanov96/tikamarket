"use client";

import { useEffect, useRef } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";

const BALI_PRESETS = [
  { label: "Denpasar", lat: -8.6705, lng: 115.2126 },
  { label: "Canggu / Seminyak", lat: -8.6594, lng: 115.1385 },
  { label: "Ubud", lat: -8.5069, lng: 115.2625 },
  { label: "Tabanan", lat: -8.5413, lng: 115.1252 },
  { label: "Jimbaran", lat: -8.7907, lng: 115.1627 },
];

export function BaliMapPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (coords: { lat: number; lng: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let active = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!active || !containerRef.current) return;

      const map = L.map(containerRef.current).setView([lat, lng], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: "tika-map-pin",
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:#c86d2d;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: pinIcon,
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChangeRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });

      map.on("click", (e) => {
        marker.setLatLng(e.latlng);
        onChangeRef.current({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      });

      mapRef.current = map;
      markerRef.current = marker;
    }

    initMap();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.panTo([lat, lng]);
    }
  }, [lat, lng]);

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      onChange({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      });
    });
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#163d28]">
          <MapPin className="w-3.5 h-3.5 text-[#c86d2d]" />
          Klik atau geser pin di peta ({lat.toFixed(4)}, {lng.toFixed(4)})
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleUseCurrentLocation}
        >
          <LocateFixed className="w-3.5 h-3.5" />
          Gunakan GPS Saya
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {BALI_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange({ lat: preset.lat, lng: preset.lng })}
            className="rounded-full border border-[#c5d9c9] bg-[#f4f8f4] px-2.5 py-1 text-[11px] font-medium text-[#344d3c] hover:border-[#286044] cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        className="relative isolate z-0 h-56 sm:h-64 w-full rounded-xl border border-[#c5d9c9] overflow-hidden"
      />
    </div>
  );
}
