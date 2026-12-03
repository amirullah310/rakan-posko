import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

/**
 * Hapus akun sendiri. Akun yang sudah punya jejak data (posko, klaim,
 * laporan, stok) tidak bisa dihapus: datanya append-only dan harus tetap
 * menyimpan siapa pencatatnya. `canDelete` berasal dari Gate "delete-account".
 */
export default function DeleteUser({ canDelete }: { canDelete: boolean }) {
    const passwordInput = useRef<HTMLInputElement>(null);

    return (
        <div className="space-y-6">
            <Heading
                variant="small"
                title="Hapus akun"
                description="Menghapus akun dan data profil Anda."
            />

            {!canDelete ? (
                <p className="rounded-lg border bg-muted/50 p-4 text-sm">
                    Akun ini tidak bisa dihapus karena sudah punya riwayat
                    (posko, klaim bantuan, atau laporan). Riwayat itu dibutuhkan
                    agar data bantuan tetap bisa ditelusuri. Hubungi koordinator
                    bila ada keperluan.
                </p>
            ) : (
                <div className="space-y-4 rounded-lg border border-red-100 bg-red-50 p-4 dark:border-red-200/10 dark:bg-red-700/10">
                    <div className="relative space-y-0.5 text-red-700 dark:text-red-100">
                        <p className="font-medium">Perhatian</p>
                        <p className="text-sm">
                            Akun yang dihapus tidak bisa dikembalikan.
                        </p>
                    </div>

                    <Dialog>
                        <DialogTrigger asChild>
                            <Button
                                variant="destructive"
                                data-test="delete-user-button"
                            >
                                Hapus akun
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogTitle>Yakin menghapus akun?</DialogTitle>
                            <DialogDescription>
                                Akun dan data profil akan dihapus permanen.
                                Masukkan kata sandi untuk mengonfirmasi.
                            </DialogDescription>

                            <Form
                                {...ProfileController.destroy.form()}
                                options={{
                                    preserveScroll: true,
                                }}
                                onError={() => passwordInput.current?.focus()}
                                resetOnSuccess
                                className="space-y-6"
                            >
                                {({
                                    resetAndClearErrors,
                                    processing,
                                    errors,
                                }) => (
                                    <>
                                        <div className="grid gap-2">
                                            <Label htmlFor="delete-password">
                                                Kata sandi
                                            </Label>
                                            <PasswordInput
                                                id="delete-password"
                                                name="password"
                                                ref={passwordInput}
                                                autoComplete="current-password"
                                            />
                                            <InputError
                                                message={errors.password}
                                            />
                                        </div>

                                        <DialogFooter className="gap-2">
                                            <DialogClose asChild>
                                                <Button
                                                    variant="secondary"
                                                    onClick={() =>
                                                        resetAndClearErrors()
                                                    }
                                                >
                                                    Batal
                                                </Button>
                                            </DialogClose>

                                            <Button
                                                variant="destructive"
                                                disabled={processing}
                                                asChild
                                            >
                                                <button
                                                    type="submit"
                                                    data-test="confirm-delete-user-button"
                                                >
                                                    Hapus akun
                                                </button>
                                            </Button>
                                        </DialogFooter>
                                    </>
                                )}
                            </Form>
                        </DialogContent>
                    </Dialog>
                </div>
            )}
        </div>
    );
}
