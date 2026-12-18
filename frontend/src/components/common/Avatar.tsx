export function Avatar({
  initials,
  color = "blue",
  small = false,
}: {
  initials: string;
  color?: string;
  small?: boolean;
}) {
  return <span className={`avatar avatar-${color} ${small ? "avatar-sm" : ""}`}>{initials}</span>;
}
