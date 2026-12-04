# Building with shadcn/ui

The design system maps one-to-one onto shadcn/ui (Tailwind v4, Radix primitives, lucide icons). Use stock shadcn components wherever the map below says so, and the three custom files in `shadcn/components/` for what shadcn doesn't have.

## Setup

1. `npx shadcn@latest init`, base colour **neutral**, CSS variables on.
2. Replace the `:root`, `.dark` and `@theme inline` blocks of `app/globals.css` with `shadcn/globals.css` from this system. It holds every colour token for light and dark, the radius (`--radius: 0.625rem`), the four shadows as `shadow-xs/sm/md/lg`, Geist as `font-sans` / `font-mono`, and the accessible focus style.
3. Load Geist with `next/font` (`Geist`, `Geist_Mono`), exposing `--font-geist-sans` and `--font-geist-mono`. Switch themes with `next-themes` (`attribute="class"`).
4. Add the components: `npx shadcn@latest add alert alert-dialog badge button button-group card checkbox command dropdown-menu empty field input input-group input-otp item kbd label popover progress select separator sheet sidebar skeleton sonner spinner textarea toggle-group tooltip drawer`.
5. Copy `shadcn/components/score-ring.tsx`, `faceted-filter.tsx` and `job-card.tsx` into `components/` (they import from `@/components/ui/*`).

## Tokens

| Design system token | CSS variable | Tailwind class | Used for |
| --- | --- | --- | --- |
| `background` / `foreground` | `--background` / `--foreground` | `bg-background`, `text-foreground` | Page, sidebar, primary text |
| `card` | `--card` | `bg-card` | Cards, panels, inputs |
| `popover` | `--popover` | `bg-popover` | Select, DropdownMenu, Popover, Command |
| `primary` / `primary-foreground` | `--primary` | `bg-primary` | Default Button (ink), checked boxes |
| `secondary` | `--secondary` | `bg-secondary` | Filter-count Badges |
| `muted` / `muted-foreground` | `--muted` | `bg-muted`, `text-muted-foreground` | Wells, meta pills, secondary text |
| `accent` | `--accent` | `bg-accent` | **Hover only**: menu items, ghost/outline buttons, nav |
| `destructive` | `--destructive` | `bg-destructive` | Delete buttons, invalid fields |
| `border` / `input` / `ring` | `--border` / `--input` / `--ring` | `border`, `border-input`, `outline-ring` | Hairlines / field borders (3:1) / focus |
| `brand`, `brand-soft`, `brand-ink`, `brand-foreground` | `--brand*` | `bg-brand`, `bg-brand-soft`, `text-brand-ink` | Score ring, matched skills, active nav icon, links |
| `border-strong` | `--border-strong` | `border-border-strong` | Dashed filter triggers, missing skills |
| `track` | `--track` | `bg-track` | Ring track, meters, progress |
| `warning-*`, `info-*`, `destructive-soft/-ink` | same | `bg-warning-soft text-warning-ink` … | Alert and Badge variants |
| `inverse*` | same | `bg-inverse text-inverse-foreground` | Sonner toast |
| `showcase*` | same | `bg-showcase` | Sign-in brand panel |
| `radius-sm/md/lg/xl/2xl` | derived from `--radius` | `rounded-sm` … `rounded-2xl` | 6 / 8 / 10 / 14 / 18 px |
| `shadow-xs/sm/md/lg` | `--elevation-*` | `shadow-xs` … `shadow-lg` | Controls / resting card / hover / floating |

Note: shadcn's `accent` is its hover colour. The brand emerald is `brand`, so `bg-accent` never turns anything green.

## Variants to add

Edit the generated files once; everything else stays stock.

- **button.tsx**: keep `default` (ink `primary`); add `hover:bg-primary-hover` to it; add size `lg: "h-11 rounded-[10px] px-[18px] text-[15px]"` for the sign-in button; give every variant `shadow-xs` except `ghost` and `link`; replace the `focus-visible:ring-*` classes with nothing (the global `:focus-visible` outline in `globals.css` covers it).
- **badge.tsx**: add `warning: "border-transparent bg-warning-soft text-warning-ink"` and `brand: "border-transparent bg-brand-soft text-brand-ink"`.
- **alert.tsx**: add `warning: "bg-warning-soft text-warning-ink border-transparent"` and `info: "bg-info-soft text-info-ink border-transparent"`; make `destructive` `bg-destructive-soft text-destructive-ink border-transparent`.
- **card.tsx**: default `rounded-xl shadow-sm`; job cards add the hover lift (see `job-card.tsx`).
- **select.tsx / dropdown-menu.tsx / command.tsx**: items keep shadcn's `focus:bg-accent`; add `focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring` so keyboard focus shows a ring, not only a grey fill. `SelectTrigger`: add `bg-card shadow-xs data-[state=open]:border-ring data-[state=open]:ring-[3px] data-[state=open]:ring-brand-soft`.
- **sonner.tsx**: `toastOptions={{ classNames: { toast: "bg-inverse text-inverse-foreground border-0 rounded-lg shadow-lg", actionButton: "!bg-transparent !text-inverse-action underline font-semibold" } }}`, `position="bottom-center"`, `duration={8000}`.

## Component map

| Design system | shadcn/ui | Notes |
| --- | --- | --- |
| Button | `Button`, `ButtonGroup`, `Spinner` | primary = `default`, secondary = `outline`, quiet = `ghost` |
| TextField | `Field`, `FieldLabel`, `Input`, `Textarea`, `FieldDescription`, `FieldError` | Search: `InputGroup` + `Kbd` |
| OtpInput | `InputOTP`, `InputOTPGroup`, `InputOTPSlot` | `maxLength={6}`, digits only |
| Select | `Select` + `SelectTrigger` / `SelectContent position="popper"` / `SelectItem` | Sort, notice period |
| DropdownMenu | `DropdownMenu` + `RadioGroup` / `Shortcut` / `Separator` | Account menu, overflow actions |
| FacetedFilter | `Popover` + `Command` (`faceted-filter.tsx`) | Location, Work mode, Source, Posted |
| LinkChooser | `ButtonGroup` + `DropdownMenu` | Inside `job-card.tsx` |
| TagInput | `Badge` chips + `input` in an Input-styled box | No shadcn primitive |
| SegmentedControl | `ToggleGroup type="multiple" variant="outline"` | Work mode |
| Checkbox | `Checkbox` + `Label` | Consent |
| Score | `ScoreRing` (`score-ring.tsx`) + `Tooltip` | |
| SkillChip, Badge | `Badge` (+ `brand`, `warning` variants) | |
| JobCard | `Card` (`job-card.tsx`) | |
| JobDetail | sticky column ≥1100px, `Sheet side="right"` below, full-screen route on phones | |
| JobsToolbar | `InputGroup`, `Select`, `FacetedFilter` ×4, `Button`, `Progress` | |
| TrackedRow | `Item`, `ItemGroup`, `ItemSeparator` | Applied, Dismissed |
| Alert | `Alert` (+ `warning`, `info`) | |
| Toast | `Sonner` with `action` | Undo |
| EmptyState | `Empty` | |
| Skeleton | `Skeleton` | |
| ApplyPrompt, ConfirmDialog | `AlertDialog` (phones: `Drawer`) | |
| Navigation | `Sidebar` (desktop) + custom bottom tab bar (phones) | Account menu in `SidebarFooter` |
| Filters on phones | `Drawer` / `Sheet side="bottom"` with Command lists | |
| CvDropzone | custom (react-dropzone) + `Progress` + `Spinner` | |

## Dropdown rules

- Never a bare native `<select>` on desktop. One value from a short list → `Select`. Many values, or a list worth searching → `FacetedFilter`. Actions → `DropdownMenu`.
- Content is `bg-popover`, `border`, `rounded-md`, `shadow-lg`, `p-1`, and opens with shadcn's `animate-in fade-in-0 zoom-in-95` (keep the defaults).
- Items are 32px tall, `rounded-sm`, `text-sm`; icons 16px `text-muted-foreground`; selected = check on the right (Select) or a filled checkbox square (Command); counts are `font-mono text-xs text-muted-foreground` on the right.
- Triggers show their state in words: `Sort: Best match`, `Location | Kolkata | Remote India`, `Source | 3 selected`.
