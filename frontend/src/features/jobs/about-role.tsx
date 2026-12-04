/** A label is up to four capitalised words ("Employment Type"), so ordinary sentences don't count. */
const LABEL = /^((?:[A-Z][A-Za-z0-9/()-]*)(?: (?:[A-Z][A-Za-z0-9/()-]*|&|and|of)){0,3})\s*:\s+(\S.{0,119})$/

/** Many descriptions open with "Label: value" lines; those read better as a small table. */
export function splitDescription(description: string) {
  const lines = description.split("\n")
  const facts: [string, string][] = []
  let at = 0
  for (; at < lines.length && facts.length < 8; at++) {
    const line = lines[at]!.trim()
    if (!line) continue
    const match = LABEL.exec(line)
    if (!match) break
    facts.push([match[1]!, match[2]!])
  }
  // One line alone isn't a table.
  if (facts.length < 2) return { facts: [] as [string, string][], rest: description.trim() }
  return { facts, rest: lines.slice(at).join("\n").trim() }
}

/** Plain text only: the description comes from outside and is never treated as HTML. */
export function AboutRole({ description }: { description: string }) {
  const { facts, rest } = splitDescription(description)
  if (!facts.length && !rest) return <p className="text-sm text-muted-foreground">No description given.</p>

  return (
    <div className="grid gap-3">
      {facts.length > 0 && (
        <dl className="grid grid-cols-[minmax(90px,128px)_minmax(0,1fr)] overflow-hidden rounded-lg border text-[13px] leading-5">
          {facts.map(([label, value], i) => (
            <div key={`${label}-${i}`} className="contents">
              <dt className="border-t bg-muted px-3 py-2 text-muted-foreground [div:first-child>&]:border-t-0">{label}</dt>
              <dd className="border-t px-3 py-2 break-words [div:first-child>&]:border-t-0">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {rest && <p className="text-sm leading-[23px] break-words whitespace-pre-line">{rest}</p>}
    </div>
  )
}
