import Image from "next/image";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border md:grid-cols-2">
        <section className="relative flex flex-col items-center justify-center gap-2 overflow-hidden px-8 pt-8 pb-4 text-center md:min-h-[560px] md:border-r md:pb-40">
          <Image src="/brand/logo-mark.png" alt="MoveSync" width={160} height={160} loading="eager" className="size-28 rounded-[18%] md:size-36" />
          <h1 className="text-2xl font-bold">Administrator Portal</h1>
          <p className="max-w-xs text-sm text-muted-foreground">
            Manage drivers, vehicles, routes, and driver applications across Metro Cebu.
          </p>
          <Image
            src="/illustrations/road-element.png"
            alt=""
            width={1448}
            height={1086}
            loading="eager"
            className="pointer-events-none absolute -bottom-16 -left-10 hidden h-auto w-[120%] max-w-none md:block"
          />
        </section>
        <section className="flex flex-col justify-center px-6 py-10 sm:px-10">{children}</section>
      </div>
    </main>
  );
}
