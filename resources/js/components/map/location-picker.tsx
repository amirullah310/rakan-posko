import 'leaflet/dist/leaflet.css';
import { Crosshair, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    CircleMarker,
    MapContainer,
    TileLayer,
    useMap,
    useMapEvents,
} from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { MAP_CENTER, MAP_ZOOM, OSM_ATTRIBUTION, OSM_TILES } from './posko-map';

export interface LatLng {
    lat: number;
    lng: number;
}

interface Props {
    value: LatLng | null;
    onChange: (point: LatLng) => void;
}

/** Zoom saat titik dipilih: cukup dekat untuk melihat jalan & bangunan. */
const PICK_ZOOM = 16;

/**
 * Pilih titik lokasi posko (PRD §5 F0): ketuk peta atau pakai GPS HP.
 * Koordinat dibulatkan 6 desimal (±10 cm) agar tidak terlihat "palsu presisi".
 */
export function LocationPicker({ value, onChange }: Props) {
    const [locating, setLocating] = useState(false);
    const [geoError, setGeoError] = useState<string | null>(null);

    const pick = (lat: number, lng: number): void => {
        onChange({ lat: round6(lat), lng: round6(lng) });
    };

    const useMyLocation = (): void => {
        if (!('geolocation' in navigator)) {
            setGeoError('Perangkat ini tidak mendukung lokasi. Ketuk peta.');

            return;
        }

        setLocating(true);
        setGeoError(null);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocating(false);
                pick(position.coords.latitude, position.coords.longitude);
            },
            (error) => {
                setLocating(false);
                setGeoError(
                    error.code === error.PERMISSION_DENIED
                        ? 'Izin lokasi ditolak. Ketuk titik posko di peta.'
                        : 'Lokasi tidak ditemukan. Ketuk titik posko di peta.',
                );
            },
            { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
        );
    };

    return (
        <div className="flex flex-col gap-2">
            <div className="relative isolate h-64 overflow-hidden rounded-lg border sm:h-80">
                <MapContainer
                    center={value ? [value.lat, value.lng] : MAP_CENTER}
                    zoom={value ? PICK_ZOOM : MAP_ZOOM}
                    className="size-full cursor-crosshair"
                    scrollWheelZoom
                >
                    <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILES} />
                    <ClickToPick onPick={pick} />
                    {value && (
                        <>
                            <FlyTo point={value} />
                            <CircleMarker
                                center={[value.lat, value.lng]}
                                radius={10}
                                pathOptions={{
                                    color: '#ffffff',
                                    weight: 3,
                                    fillColor: '#1d4ed8',
                                    fillOpacity: 1,
                                }}
                            />
                        </>
                    )}
                </MapContainer>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={useMyLocation}
                    disabled={locating}
                >
                    {locating ? (
                        <LoaderCircle aria-hidden className="animate-spin" />
                    ) : (
                        <Crosshair aria-hidden />
                    )}
                    Gunakan lokasi saya
                </Button>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                    {value
                        ? `Titik: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
                        : 'Belum ada titik. Ketuk lokasi posko di peta.'}
                </p>
            </div>
            {geoError && (
                <p role="alert" className="text-sm text-amber-800">
                    {geoError}
                </p>
            )}
        </div>
    );
}

function ClickToPick({
    onPick,
}: {
    onPick: (lat: number, lng: number) => void;
}) {
    useMapEvents({
        click: (event) => onPick(event.latlng.lat, event.latlng.lng),
    });

    return null;
}

/** Geser peta ke titik terpilih (mis. hasil GPS), tanpa memperkecil zoom pengguna. */
function FlyTo({ point }: { point: LatLng }) {
    const map = useMap();

    useEffect(() => {
        map.setView([point.lat, point.lng], Math.max(map.getZoom(), PICK_ZOOM));
    }, [map, point.lat, point.lng]);

    return null;
}

function round6(value: number): number {
    return Math.round(value * 1e6) / 1e6;
}
