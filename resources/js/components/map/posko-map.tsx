import 'leaflet/dist/leaflet.css';
import { latLngBounds } from 'leaflet';
import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { MapPosko } from '@/types/domain';
import { PoskoMarker } from './posko-marker';

/** Pusat awal: Lhokseumawe (PRD F3.1 AC1). */
export const MAP_CENTER: [number, number] = [5.18, 97.14];
export const MAP_ZOOM = 11;
export const OSM_ATTRIBUTION =
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

interface PoskoMapProps {
    poskos: MapPosko[];
    selectedId: number | null;
    onSelect: (id: number) => void;
    /** Matikan di peta pratinjau agar gulir halaman tidak tersangkut di peta. */
    scrollWheelZoom?: boolean;
}

export function PoskoMap({
    poskos,
    selectedId,
    onSelect,
    scrollWheelZoom = true,
}: PoskoMapProps) {
    return (
        <MapContainer
            center={MAP_CENTER}
            zoom={MAP_ZOOM}
            className="size-full"
            scrollWheelZoom={scrollWheelZoom}
        >
            <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILES} />
            <FitOnFirstLoad poskos={poskos} />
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
