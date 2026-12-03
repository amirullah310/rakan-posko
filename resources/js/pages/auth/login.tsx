import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import InputError from '@/components/input-error';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';

interface DemoInfo {
    password: string;
    accounts: { email: string; label: string; hint: string }[];
}

type Props = {
    status?: string;
    /** Hanya ada bila DEMO_MODE=true (versi lomba). */
    demo: DemoInfo | null;
};

export default function Login({ status, demo }: Props) {
    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    const fillDemo = (email: string): void => {
        if (!demo || !emailRef.current || !passwordRef.current) {
            return;
        }

        emailRef.current.value = email;
        passwordRef.current.value = demo.password;
        passwordRef.current.form?.requestSubmit();
    };

    return (
        <>
            <Head title="Masuk" />

            {demo && (
                <section
                    aria-labelledby="demo-title"
                    className="flex flex-col gap-3 rounded-lg border border-dashed p-4"
                >
                    <div>
                        <h2 id="demo-title" className="text-sm font-semibold">
                            Coba dengan akun demo
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Data dan akun ini fiktif. Kata sandi semua akun:{' '}
                            <code className="rounded bg-muted px-1 font-mono">
                                {demo.password}
                            </code>
                        </p>
                    </div>
                    <ul className="flex flex-col gap-2">
                        {demo.accounts.map((account) => (
                            <li key={account.email}>
                                <button
                                    type="button"
                                    onClick={() => fillDemo(account.email)}
                                    className="flex w-full flex-col rounded-md border px-3 py-2 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span className="text-sm font-medium">
                                        Masuk sebagai {account.label}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {account.hint}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <PasskeyVerify />

            {status && (
                <p className="rounded-md bg-green-50 p-3 text-center text-sm font-medium text-green-800">
                    {status}
                </p>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    ref={emailRef}
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="nama@contoh.id"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">Kata sandi</Label>
                                <PasswordInput
                                    ref={passwordRef}
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label htmlFor="remember">Ingat saya</Label>
                            </div>

                            <Button
                                type="submit"
                                className="w-full"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                Masuk
                            </Button>
                        </div>

                        <p className="text-center text-sm text-muted-foreground">
                            Belum punya akun?{' '}
                            <TextLink href={register()} tabIndex={5}>
                                Daftar sebagai relawan
                            </TextLink>
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Masuk ke Rakan Posko',
    description: 'Untuk relawan, petugas posko, dan koordinator.',
};
