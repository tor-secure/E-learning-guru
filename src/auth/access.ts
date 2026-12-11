export function learnerSessionAllowed(session: { user?: { id?: string } } | null) {
  return Boolean(session?.user?.id);
}
