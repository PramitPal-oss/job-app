import { Brand } from "@/components/layout/brand"
import { CompanyTile } from "@/components/shared/company-tile"

const samples = [
  ["Full Stack Developer", "Brightloop Labs", "Kolkata", 86],
  ["Senior Frontend Engineer", "Kestrel Finserv", "Remote India", 81],
  ["Full Stack Developer", "Tidewater Analytics", "Bengaluru", 74],
] as const

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="hidden flex-col justify-between gap-8 bg-showcase px-11 py-9 text-showcase-foreground min-[900px]:flex">
        <div className="[&_div]:text-showcase-foreground [&_span]:bg-showcase-foreground [&_span]:text-showcase">
          <Brand />
        </div>
        <div className="grid gap-6">
          <p className="max-w-[440px] text-[34px] leading-10 font-semibold tracking-[-0.035em]">
            Every matching job, <em className="text-showcase-muted not-italic">in one calm list.</em>
          </p>
          <ul aria-hidden className="grid max-w-[420px] gap-2.5">
            {samples.map(([title, company, place, score], i) => (
              <li key={company} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3" style={{ marginLeft: i * 24 }}>
                <CompanyTile name={company} className="size-8 border-white/10 bg-white/10 text-xs" />
                <span className="flex-1 text-[13px]">
                  {title}
                  <span className="block text-showcase-muted">
                    {company} · {place}
                  </span>
                </span>
                <span className="rounded-full border border-white/15 px-2 font-mono text-xs">{score}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="max-w-[380px] text-[13px] text-showcase-muted">
          Upload your CV once. We match openings from the sources we can reach; you apply on their sites.
        </p>
      </aside>
      <div className="grid place-items-center px-4 py-10">
        <div className="grid w-full max-w-[380px] gap-5">
          <div className="min-[900px]:hidden">
            <Brand />
          </div>
          {children}
        </div>
      </div>
    </main>
  )
}
