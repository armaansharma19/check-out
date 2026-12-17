const projectAreas = [
  {
    number: "01",
    title: "Owner workspace",
    description: "Products, employees, transactions, and sales insights.",
    status: "Planned",
  },
  {
    number: "02",
    title: "Employee checkout",
    description: "A phone-first scanner, product confirmation, and cart flow.",
    status: "Planned",
  },
  {
    number: "03",
    title: "Secure platform",
    description: "Tenant-aware APIs, PostgreSQL, and reliable billing records.",
    status: "Planned",
  },
];

export default function App() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#101713] text-[#f3f7f3]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(89,190,130,0.15),_transparent_42%)]" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between border-b border-white/10 pb-5">
          <a href="https://github.com/armaansharma19/check-out" className="flex items-center gap-3 no-underline">
            <span className="grid size-10 place-items-center rounded-xl bg-[#a8efbd] text-lg font-black text-[#102016]">
              C
            </span>
            <span className="text-lg font-semibold tracking-tight">check-out</span>
          </a>
          <span className="rounded-full border border-[#a8efbd]/25 bg-[#a8efbd]/10 px-3 py-1 text-xs font-medium tracking-wide text-[#a8efbd]">
            PROJECT IN DEVELOPMENT
          </span>
        </header>

        <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.24em] text-[#a8efbd]">
              Retail checkout, rethought
            </p>
            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-6xl lg:text-7xl">
              Scan it.
              <br />
              Confirm it.
              <br />
              <span className="text-[#a8efbd]">Check out.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/60 sm:text-lg">
              A QR-powered point-of-sale platform for independent marts, with
              an owner dashboard and a simple employee experience built for
              phones.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a
                href="https://github.com/armaansharma19/check-out"
                className="rounded-xl bg-[#a8efbd] px-5 py-3 text-sm font-semibold text-[#102016] transition hover:bg-[#c3f6d0]"
              >
                View source on GitHub <span aria-hidden="true">↗</span>
              </a>
              <a
                href="https://github.com/armaansharma19/check-out/blob/main/docs/PROJECT_SPEC.md"
                className="rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-white/80 transition hover:border-white/30 hover:bg-white/5"
              >
                Read project scope
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/20 backdrop-blur sm:p-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <div>
                <p className="text-sm font-medium text-white/90">Project foundation</p>
                <p className="mt-1 text-xs text-white/40">The first building block</p>
              </div>
              <span className="rounded-full bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-200">
                Scaffolding
              </span>
            </div>

            <div className="space-y-3 pt-5">
              {projectAreas.map((area) => (
                <article
                  key={area.number}
                  className="rounded-2xl border border-white/[0.07] bg-black/15 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-3">
                      <span className="pt-0.5 font-mono text-xs text-[#a8efbd]/65">
                        {area.number}
                      </span>
                      <div>
                        <h2 className="text-sm font-semibold text-white/90">
                          {area.title}
                        </h2>
                        <p className="mt-1.5 text-sm leading-6 text-white/45">
                          {area.description}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/40">
                      {area.status}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-5 text-xs leading-5 text-white/35">
              This is the development placeholder. Product features will be
              added and tested in stages.
            </p>
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <span>Built for small retail teams.</span>
          <span>React · Vite · Tailwind CSS · Node.js · PostgreSQL</span>
        </footer>
      </div>
    </main>
  );
}
