import { Link } from '@inertiajs/react';
import { Marker, Popup } from 'react-leaflet';
import { formatNumber } from '@/lib/format';
import { POSKO_STATUS } from '@/lib/status';
import { markerIcon } from './marker-icons';
import { show } from '@/routes/poskos';
import type { MapPosko } from '@/types/domain';

interface PoskoMarkerProps {
    posko: MapPosko;
    selected: boolean;
    onSelect: (id: number) => void;
}

/**
 * Penanda posko berwarna status + simbol (PRD F3.1 AC2). Ikon disimpan di
 * cache per status, jadi polling hanya mengganti ikon tanpa membuat ulang marker.
 */
export function PoskoMarker({ posko, selected, onSelect }: PoskoMarkerProps) {
    const meta = POSKO_STATUS[posko.status];

    return (
        <Marker
            position={[posko.lat, posko.lng]}
            icon={markerIcon(posko.status, selected)}
            zIndexOffset={selected ? 1000 : 0}
            title={`${posko.name}: ${meta.label}`}
            alt={`${posko.name}: ${meta.label}`}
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
        </Marker>
    );
}
