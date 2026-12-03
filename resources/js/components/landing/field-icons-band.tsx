import { FIELD_ICONS } from '@/lib/gotong-royong';
import type { FieldIcon } from '@/lib/gotong-royong';
import { cn } from '@/lib/utils';
import { Em, SectionHeading } from './section-heading';

const half = Math.ceil(FIELD_ICONS.length / 2);
const ROWS: FieldIcon[][] = [
    FIELD_ICONS.slice(0, half),
    FIELD_ICONS.slice(half),
];

/**
 * Pita ikon lapangan seri Gotong Royong: dua baris yang bergeser pelan ke
 * arah berlawanan. Saat pengguna meminta gerak dikurangi, baris berhenti dan
 * bisa digeser manual. Salinan kedua tiap baris hanya untuk ilusi tanpa ujung,
 * jadi disembunyikan dari pembaca layar.
 */
export function FieldIconsBand() {
    return (
        <section
            aria-labelledby="field-title"
            className="flex flex-col gap-10 overflow-hidden pb-28"
        >
            <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
                <SectionHeading
                    id="field-title"
                    title={
                        <>
                            Gotong royong butuh <Em>banyak tangan</Em>
                        </>
                    }
                    description="Dari galon air sampai perahu motor: inilah yang bergerak di lapangan setiap hari. Rakan Posko membantu semuanya sampai ke posko yang tepat."
                />
            </div>

            <div className="flex flex-col gap-3">
                {ROWS.map((row, i) => (
                    <div
                        key={i}
                        className="group flex [scrollbar-width:none] overflow-x-auto motion-safe:overflow-hidden"
                    >
                        {[0, 1].map((copy) => (
                            <ul
                                key={copy}
                                aria-hidden={copy === 1 || undefined}
                                className={cn(
                                    'flex shrink-0 gap-3 pr-3 group-hover:[animation-play-state:paused] motion-safe:animate-[marquee_60s_linear_infinite]',
                                    i === 1 &&
                                        'motion-safe:[animation-direction:reverse]',
                                    copy === 1 && 'motion-reduce:hidden',
                                )}
                            >
                                {row.map((icon) => (
                                    <li
                                        key={icon.name}
                                        className="flex shrink-0 items-center gap-2.5 rounded-full border bg-card py-2 pr-5 pl-2"
                                    >
                                        <img
                                            src={icon.src}
                                            alt=""
                                            aria-hidden
                                            width={40}
                                            height={40}
                                            className="size-10 rounded-full bg-[#fff6dc] p-1.5"
                                        />
                                        <span className="text-sm font-medium whitespace-nowrap">
                                            {icon.label}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ))}
                    </div>
                ))}
            </div>
        </section>
    );
}
