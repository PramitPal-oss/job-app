// A list box is rounded-xl with a 1px border, so its end rows use a radius 1px smaller.
export const roundFirstRow = "[&>li:first-child>article]:rounded-t-[calc(var(--radius-xl)-1px)] [&>li:first-child>article]:border-t-0"
export const roundLastRow = "[&>li:last-child>article]:rounded-b-[calc(var(--radius-xl)-1px)]"
