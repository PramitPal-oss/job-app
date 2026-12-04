"use client"

import { UploadIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const CV_MAX_BYTES = 5 * 1024 * 1024

/** Returns a message if the file can't be accepted. The server checks again. */
export function cvFileError(file: File) {
  if (!/\.(pdf|docx)$/i.test(file.name)) return `"${file.name}" isn't a PDF or DOCX. Choose another file.`
  if (file.size > CV_MAX_BYTES) return `"${file.name}" is over 5 MB. Choose a smaller file.`
  return null
}

export function DropZone({ disabled, onFile }: { disabled?: boolean; onFile: (file: File) => void }) {
  const input = React.useRef<HTMLInputElement>(null)
  const [over, setOver] = React.useState(false)

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const file = e.dataTransfer.files[0]
        if (file && !disabled) onFile(file)
      }}
      className={cn(
        "grid justify-items-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-border-strong bg-muted px-6 py-9 text-center",
        over && "border-brand bg-brand-soft",
        disabled && "opacity-70"
      )}
    >
      <span className="mb-1.5 grid size-11 place-items-center rounded-lg border bg-card shadow-sm">
        <UploadIcon className="size-5" aria-hidden />
      </span>
      <p className="text-[15px] font-semibold">{over ? "Drop to upload" : "Drag your CV here"}</p>
      <p className="text-xs text-muted-foreground">PDF or DOCX, up to 5 MB</p>
      <Button type="button" variant="outline" size="sm" className="mt-1.5" disabled={disabled} onClick={() => input.current?.click()}>
        Choose a file
      </Button>
      <input
        ref={input}
        type="file"
        aria-label="CV file"
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) onFile(file)
        }}
      />
    </div>
  )
}
