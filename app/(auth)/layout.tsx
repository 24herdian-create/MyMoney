import { asset } from "@/lib/base";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Panel brand (PC) */}
      <div className="relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/icon.svg")} alt="" width={40} height={40} />
          <span className="text-xl font-extrabold">MyMoney</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">Uangmu jelas ke mana perginya.</h2>
          <p className="mt-4 text-emerald-100/80">
            Catat transaksi, pantau aset, atur anggaran, dan lunasi hutang — semuanya dalam satu tempat, di HP maupun PC.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 text-sm">
            {[["💸", "Transaksi"], ["🎯", "Anggaran"], ["📈", "Laporan"]].map(([i, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                <div className="text-2xl">{i}</div>
                <div className="mt-2 font-semibold">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-emerald-100/60">© MyMoney</p>
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-96 w-96 rounded-full bg-lime-400/10 blur-3xl" />
      </div>
      {/* Form */}
      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
