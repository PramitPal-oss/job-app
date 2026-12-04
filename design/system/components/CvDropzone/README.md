# CvDropzone

The CV upload area: drag-and-drop or file picker for one PDF or DOCX, then upload progress, then "AI is reading your CV".

- **shadcn/ui:** custom drop area (e.g. react-dropzone) styled `border-2 border-dashed border-border-strong rounded-xl bg-muted`; progress = `Progress`; reading = `Spinner` in a `bg-brand-soft` `Item`.
- Provide: `state` (`ready` | `over` | `uploading` | `reading` | `error`), file name and size, progress percent.
- Accepts `.pdf,.docx`, up to 5 MB. Reject other types before uploading, with a message that names what is allowed.
- The drop area is also a button-labelled file input; keyboard users use "Choose a file".
- Disabled until both privacy and consent boxes are ticked (see PrivacyConsent); show the reason under it.
- Progress is a real `progressbar` with a percentage in text. "AI is reading your CV…" is `role="status"`.
