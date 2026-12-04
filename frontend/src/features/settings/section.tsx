/** A heading and explanation on the left, the fields on the right. */
export function Section({ id, title, help, stat, children }: { id: string; title: string; help: string; stat?: [number | string, string]; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-28 gap-4 border-t py-6 first:border-t-0 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
      <div>
        <h2 id={`${id}-h`} className="text-[15px] leading-[22px] font-semibold tracking-tight">
          {title}
        </h2>
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{help}</p>
        {stat && (
          <p className="mt-2.5 flex items-baseline gap-1.5 text-xs text-muted-foreground">
            <b className="font-mono text-lg font-medium text-foreground">{stat[0]}</b> {stat[1]}
          </p>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-4">{children}</div>
    </section>
  )
}
