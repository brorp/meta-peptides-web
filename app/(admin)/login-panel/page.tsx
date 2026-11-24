"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { api as axios } from "@/lib/axios";

export default function LoginPanelPage() {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!code.trim()) {
            toast.error("Please enter the access code");
            return;
        }

        setLoading(true);
        try {
            const { data } = await axios.post("/admin/auth/login", { code });
            if (data.success) {
                toast.success("Access granted");
                router.push(data.data?.role === "admin" ? "/panel-xyz123/orders" : "/panel-xyz123");
                router.refresh();
            } else {
                toast.error(data.message || "Access denied");
            }
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Access denied");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="meta-admin admin-auth-shell">
            <div className="admin-auth-grid">
                <section className="flex min-h-[42vh] flex-col justify-between p-5 sm:min-h-[48vh] sm:p-10 lg:p-14">
                    <div className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-2.5">
                            <Image src="/logo.webp" alt="" width={537} height={390} className="h-8 w-9 object-contain" priority />
                            <Image src="/title-nav.png" alt="MetaWellness" width={2000} height={334} className="h-4 w-auto" priority />
                        </span>
                        <span className="admin-kicker">Internal / 2026</span>
                    </div>

                    <div className="my-9 max-w-4xl sm:my-16 lg:my-8">
                        <p className="admin-kicker mb-5 flex items-center gap-3 sm:mb-7">
                            <span className="admin-signal-dot" />
                            Research operations
                        </p>
                        <h1 className="text-[3.6rem] font-medium leading-[0.8] tracking-[-0.085em] text-[#1d1d21] sm:text-[clamp(4rem,10vw,9.5rem)]">
                            Control.<br />Room.
                        </h1>
                    </div>

                    <div className="hidden max-w-xl items-end justify-between gap-6 border-t border-black/15 pt-5 text-[0.68rem] leading-relaxed text-black/50 sm:flex">
                        <p>Private workspace for orders, inventory, customers, and laboratory records.</p>
                        <span className="shrink-0 font-mono text-black/35">MW—OPS</span>
                    </div>
                </section>

                <section className="flex items-center justify-center bg-[#1d1d21] p-6 sm:p-10 lg:p-14">
                    <div className="w-full max-w-md text-white">
                        <div className="mb-12 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 text-[#83a3ff]">
                            <LockKeyhole className="h-5 w-5" />
                        </div>
                        <p className="text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-white/40">Authorized access</p>
                        <h2 className="mt-4 text-[clamp(2.1rem,5vw,3.75rem)] font-medium leading-[0.92] tracking-[-0.06em]">
                            Enter the<br />workspace.
                        </h2>
                        <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/48">
                            Use your MetaWellness operations code to continue.
                        </p>

                        <form onSubmit={handleSubmit} className="mt-10 space-y-4">
                            <label htmlFor="access-code" className="block text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-white/42">
                                Access code
                            </label>
                            <div className="admin-auth-field flex items-center overflow-hidden rounded-2xl border border-white/12 bg-white/[0.055] transition-colors focus-within:border-[#83a3ff]/70">
                                <input
                                    id="access-code"
                                    type="password"
                                    value={code}
                                    onChange={(event) => setCode(event.target.value)}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    autoFocus
                                    disabled={loading}
                                    className="min-h-14 min-w-0 flex-1 bg-transparent px-5 text-sm tracking-[0.2em] text-white outline-none placeholder:text-white/20 disabled:opacity-50"
                                />
                                <button
                                    type="submit"
                                    disabled={loading || !code.trim()}
                                    className="mr-1 grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#83a3ff] text-[#12182a] transition-transform hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-35"
                                    aria-label={loading ? "Verifying access code" : "Enter workspace"}
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                                </button>
                            </div>
                        </form>

                        <div className="mt-12 flex items-center gap-3 text-[0.65rem] text-white/30">
                            <span className="admin-signal-dot h-1.5 w-1.5" />
                            Encrypted internal environment
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
