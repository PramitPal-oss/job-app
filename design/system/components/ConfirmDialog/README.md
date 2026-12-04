# ConfirmDialog

A blocking dialog that asks the user to confirm a destructive action: deleting the CV or deleting extracted profile details.

- **shadcn/ui:** `AlertDialog` with `AlertDialogAction className={buttonVariants({ variant: "destructive" })}`.
- Provide: title as a question ("Delete your CV?"), text that names exactly what goes and what stays, and a danger button whose label repeats the action ("Delete CV").
- Focus starts on Cancel. Esc cancels.
- Use `role="alertdialog"`.
- After deletion, show a Toast without Undo ("CV deleted").
