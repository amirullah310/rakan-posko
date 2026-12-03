interface Props {
    id: string;
    label: string;
    hint?: string;
    /** Ikon dekoratif (URL), mis. ikon kategori pengungsi. */
    icon?: string;
    value: number;
    onChange: (value: number) => void;
    error?: string;
    max?: number;
}

/**
 * Input angka besar dengan tombol − / + (PRD §15.3 "PWA Lapor").
 * Target sentuh ≥ 48 px agar mudah dipakai dengan tangan lelah / basah.
 */
export function BigNumberInput({
    id,
    label,
    hint,
    icon,
    value,
    onChange,
    error,
    max = 10_000,
}: Props) {
    const set = (next: number) => onChange(Math.min(max, Math.max(0, next)));

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3">
                <label htmlFor={id} className="flex min-w-0 items-center gap-2">
                    {icon ? (
                        <img
                            src={icon}
                            alt=""
                            aria-hidden
                            width={32}
                            height={32}
                            className="size-8 shrink-0"
                        />
                    ) : null}
                    <span className="flex min-w-0 flex-col">
                        <span className="text-lg leading-tight font-semibold">
                            {label}
                        </span>
                        {hint ? (
                            <span className="text-sm text-gray-600">
                                {hint}
                            </span>
                        ) : null}
                    </span>
                </label>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        aria-label={`Kurangi ${label}`}
                        onClick={() => set(value - 1)}
                        className="size-12 rounded-xl border-2 border-gray-300 text-2xl font-bold active:bg-gray-100"
                    >
                        −
                    </button>
                    <input
                        id={id}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={max}
                        value={Number.isNaN(value) ? '' : value}
                        onChange={(e) =>
                            set(
                                e.target.value === ''
                                    ? 0
                                    : Math.floor(Number(e.target.value)),
                            )
                        }
                        onFocus={(e) => e.target.select()}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${id}-error` : undefined}
                        className={`h-12 w-20 rounded-xl border-2 text-center text-xl font-bold ${
                            error ? 'border-status-merah' : 'border-gray-300'
                        }`}
                    />
                    <button
                        type="button"
                        aria-label={`Tambah ${label}`}
                        onClick={() => set(value + 1)}
                        className="size-12 rounded-xl bg-primary text-2xl font-bold text-white active:opacity-80"
                    >
                        +
                    </button>
                </div>
            </div>
            {error ? (
                <p
                    id={`${id}-error`}
                    className="text-sm font-medium text-red-700"
                >
                    {error}
                </p>
            ) : null}
        </div>
    );
}
