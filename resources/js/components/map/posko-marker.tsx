import { Link } from '@inertiajs/react';
import { CircleMarker, Popup } from 'react-leaflet';
import { formatNumber } from '@/lib/format';
import { POSKO_STATUS } from '@/lib/status';
import { show } from '@/routes/poskos';
import type { MapPosko } from '@/types/domain';

interface PoskoMarkerProps {
    posko: MapPosko;
    selected: boolean;
    onSelect: (id: number) => void;
}

/**
 * Marker lingkaran berwarna status (PRD F3.1 AC2). CircleMarker dipakai
 * (bukan ikon gambar) agar warna bisa berubah tanpa memuat aset tambahan.
 */
export function PoskoMarker({ posko, selected, onSelect }: PoskoMarkerProps) {
    const meta = POSKO_STATUS[posko.status];

    return (
        <CircleMarker
            center={[posko.lat, posko.lng]}
            radius={selected ? 13 : 10}
            pathOptions={{
                color: selected ? '#111827' : '#ffffff',
                weight: selected ? 3 : 2,
                fillColor: meta.color,
                fillOpacity: 0.95,
            }}
            eventHandlers={{ click: () => onSelect(posko.id) }}
        >
            <Popup>
                <p className="!m-0 font-semibold">{posko.name}</p>
                <p className="!m-0">
                    {meta.label} · {formatNumber(posko.total_refugees)} jiwa
                </p>
                {posko.status_reason && (
                    <p className="!m-0">{posko.status_reason}</p>
                )}
                <Link
                    href={show(posko.id)}
                    className="mt-1 inline-block font-semibold"
                >
                    Lihat detail →
                </Link>
            </Popup>
        </CircleMarker>
    );
}
