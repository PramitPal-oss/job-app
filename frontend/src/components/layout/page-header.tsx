export function PageHeader({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-10 bg-background/85 px-4 pt-5 pb-4 backdrop-blur-md md:px-8">
      <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.025em]">{title}</h1>
    </header>
  )
}
