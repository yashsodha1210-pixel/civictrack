import Particles from "./Particles";

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <Particles />
      <div className="glass enter relative z-10 w-full max-w-[420px] p-6 sm:p-8">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="brand-mark" aria-hidden="true">C</div>
          <p className="mt-3 text-sm font-bold tracking-[0.3em]">CIVICTRACK</p>
          <p className="mt-1 text-[10px] tracking-[0.14em] text-[var(--faint)]">FROM COMPLAINT TO CLOSURE</p>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="panel-sub">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
