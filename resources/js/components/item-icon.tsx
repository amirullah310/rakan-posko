import { itemIcon } from '@/lib/item-icons';
import { cn } from '@/lib/utils';

/**
 * Ikon barang (dekoratif: nama barang selalu ditulis di sebelahnya).
 * Tidak merender apa pun bila barang belum punya ikon.
 */
export function ItemIcon({
    code,
    className,
}: {
    code: string | null | undefined;
    className?: string;
}) {
    const src = itemIcon(code);

    if (!src) {
        return null;
    }

    return (
        <img
            src={src}
            alt=""
            aria-hidden
            width={32}
            height={32}
            className={cn(
                'size-9 shrink-0 rounded-md bg-accent p-1',
                className,
            )}
        />
    );
}
