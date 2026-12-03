import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatQty } from '@/lib/format';
import { POSKO_STATUS } from '@/lib/status';
import type { PoskoDetail } from '@/types/domain';

/** Jumlah barang kurang yang ditulis di pesan (pesan WhatsApp harus singkat). */
const MAX_ITEMS = 5;

/**
 * Teks ajakan untuk grup WhatsApp relawan: status, barang yang paling kurang,
 * dan tautan ke detail posko. Hanya data publik, tanpa kontak petugas.
 */
export function shareMessage(posko: PoskoDetail, url: string): string {
    const shortages = posko.needs
        .filter((need) => need.shortage_qty > 0)
        .slice(0, MAX_ITEMS)
        .map(
            (need) =>
                `• ${need.item_name}: kurang ${formatQty(need.shortage_qty, need.unit)}`,
        );

    return [
        `*${posko.name}* (${posko.kecamatan}, ${posko.kabupaten})`,
        `Status: ${POSKO_STATUS[posko.status].label}`,
        ...(shortages.length > 0
            ? ['', 'Masih dibutuhkan:', ...shortages]
            : ['', 'Kebutuhan 3 hari saat ini tercukupi.']),
        '',
        `Bantu lewat Rakan Posko: ${url}`,
    ].join('\n');
}

/**
 * Bagikan posko: memakai menu bagikan bawaan HP bila ada, selain itu
 * membuka WhatsApp. Tombol kedua menyalin teks untuk aplikasi lain.
 */
export function SharePosko({ posko }: { posko: PoskoDetail }) {
    const [copied, setCopied] = useState(false);

    const message = (): string => shareMessage(posko, window.location.href);

    const share = async (): Promise<void> => {
        if (typeof navigator.share === 'function') {
            try {
                await navigator.share({ title: posko.name, text: message() });

                return;
            } catch {
                // dibatalkan pengguna atau tidak didukung: lanjut ke WhatsApp
            }
        }

        window.open(
            `https://wa.me/?text=${encodeURIComponent(message())}`,
            '_blank',
            'noopener',
        );
    };

    const copy = async (): Promise<void> => {
        await navigator.clipboard.writeText(message());
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-wrap gap-2">
            <Button
                type="button"
                variant="outline"
                onClick={() => void share()}
            >
                <Share2 aria-hidden className="size-4" />
                Bagikan ke WhatsApp
            </Button>
            <Button
                type="button"
                variant="ghost"
                onClick={() => void copy()}
                aria-live="polite"
            >
                {copied ? (
                    <>
                        <Check aria-hidden className="size-4" />
                        Teks tersalin
                    </>
                ) : (
                    'Salin teks'
                )}
            </Button>
        </div>
    );
}
