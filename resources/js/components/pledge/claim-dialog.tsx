import { Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatNumber, formatQty } from '@/lib/format';
import { login } from '@/routes';
import { store } from '@/routes/pledges';
import type { ClaimTarget } from '@/types/domain';

interface Props {
    target: ClaimTarget;
    /** Dari server (PledgePolicy::create) — frontend tidak mengecek role. */
    canClaim: boolean;
    label?: string;
    className?: string;
}

/**
 * Tombol + form klaim bantuan (PRD F4.2 AC1).
 * Tamu diarahkan ke login; pengguna yang tidak boleh klaim (petugas) tidak
 * melihat tombol. Batas "≤ kurang" dicek ulang di server dengan lock.
 */
export function ClaimDialog({
    target,
    canClaim,
    label = 'Klaim',
    className,
}: Props) {
    const { auth } = usePage().props;
    const [open, setOpen] = useState(false);
    const form = useForm({
        posko_id: target.posko.id,
        item_id: target.item.id,
        qty: '',
        eta: '',
        note: '',
    });

    if (!auth.user) {
        return (
            <Button asChild variant="outline" className={className}>
                <Link href={login()}>Masuk untuk klaim</Link>
            </Button>
        );
    }

    if (!canClaim) {
        return null;
    }

    const submit = (event: React.FormEvent): void => {
        event.preventDefault();
        // datetime-local tanpa zona → kirim sebagai UTC ISO agar server tidak salah 7 jam
        form.transform((data) => ({
            ...data,
            eta: data.eta ? new Date(data.eta).toISOString() : null,
        }));
        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    const unit = target.item.unit;

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                form.clearErrors();
            }}
        >
            <DialogTrigger asChild>
                <Button className={className}>{label}</Button>
            </DialogTrigger>
            <DialogContent>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>Klaim {target.item.name}</DialogTitle>
                        <DialogDescription>
                            untuk {target.posko.name}. Masih kurang{' '}
                            <strong className="text-foreground">
                                {formatQty(target.shortage_qty, unit)}
                            </strong>
                            .
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="claim-qty">
                            Jumlah yang akan Anda kirim ({unit})
                        </Label>
                        <div className="flex gap-2">
                            <Input
                                id="claim-qty"
                                type="number"
                                inputMode="decimal"
                                min={1}
                                max={target.shortage_qty}
                                step="0.1"
                                required
                                autoFocus
                                value={form.data.qty}
                                onChange={(e) =>
                                    form.setData('qty', e.target.value)
                                }
                                aria-invalid={
                                    form.errors.qty ? true : undefined
                                }
                            />
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    form.setData(
                                        'qty',
                                        String(target.shortage_qty),
                                    )
                                }
                            >
                                Semua ({formatNumber(target.shortage_qty)})
                            </Button>
                        </div>
                        <InputError message={form.errors.qty} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="claim-eta">
                            Perkiraan tiba (opsional)
                        </Label>
                        <Input
                            id="claim-eta"
                            type="datetime-local"
                            value={form.data.eta}
                            onChange={(e) =>
                                form.setData('eta', e.target.value)
                            }
                        />
                        <InputError message={form.errors.eta} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="claim-note">Catatan (opsional)</Label>
                        <Input
                            id="claim-note"
                            maxLength={255}
                            placeholder="Mis. dikirim dengan mobil bak, kontak 08xx"
                            value={form.data.note}
                            onChange={(e) =>
                                form.setData('note', e.target.value)
                            }
                        />
                        <InputError message={form.errors.note} />
                    </div>

                    <InputError
                        message={form.errors.posko_id ?? form.errors.item_id}
                    />

                    <DialogFooter>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan…' : 'Klaim bantuan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
