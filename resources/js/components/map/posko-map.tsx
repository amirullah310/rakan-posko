import 'leaflet/dist/leaflet.css';
import { latLngBounds } from 'leaflet';
import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { MapPosko } from '@/types/domain';
import { PoskoMarker } from './posko-marker';

/** Pusat awal: Lhokseumawe (PRD F3.1 AC1). */
const CENTER: [number, number] = [5.18, 97.14];
const ZOOM = 11;

interface PoskoMapProps {
    poskos: MapPosko[];
    selectedId: number | null;
    onSelect: (id: number) => void;
}

export function PoskoMap({ poskos, selectedId, onSelect }: PoskoMapProps) {
    return (
        <MapContainer
            center={CENTER}
            zoom={ZOOM}
            className="size-full"
            scrollWheelZoom
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitOnFirstLoad poskos={poskos} />
            <FocusSelected poskos={poskos} selectedId={selectedId} />
            {poskos.map((posko) => (
                <PoskoMarker
                    key={posko.id}
                    posko={posko}
                    selected={posko.id === selectedId}
                    onSelect={onSelect}
                />
            ))}
        </MapContainer>
    );
}

/**
 * Auto-fit ke semua marker HANYA sekali, saat data pertama tiba.
 * Polling berikutnya tidak menggeser peta (PRD F3.2 AC2).
 */
function FitOnFirstLoad({ poskos }: { poskos: MapPosko[] }) {
    const map = useMap();
    const fitted = useRef(false);

    useEffect(() => {
        if (fitted.current || poskos.length === 0) {
            return;
        }

        fitted.current = true;
        map.fitBounds(
            latLngBounds(poskos.map((p): [number, number] => [p.lat, p.lng])),
            { padding: [32, 32], maxZoom: 14 },
        );
    }, [map, poskos]);

    return null;
}

/** Saat posko dipilih dari daftar, peta bergeser ke posko itu. */
function FocusSelected({
    poskos,
    selectedId,
}: {
    poskos: MapPosko[];
    selectedId: number | null;
}) {
    const map = useMap();
    const lastFocused = useRef<number | null>(null);

    useEffect(() => {
        if (selectedId === null || selectedId === lastFocused.current) {
            return;
        }

        const posko = poskos.find((p) => p.id === selectedId);

        if (posko) {
            lastFocused.current = selectedId;
            map.flyTo([posko.lat, posko.lng], Math.max(map.getZoom(), 13), {
                duration: 0.6,
            });
        }
    }, [map, poskos, selectedId]);

    return null;
}
