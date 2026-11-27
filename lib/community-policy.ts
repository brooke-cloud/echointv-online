export function isCommunityAdmin(user: { role: string; email: string } | null | undefined): boolean {
  if (!user) return false;
  return user.role === "ADMIN" || ["admin@echointv.com", "shihaoy74@gmail.com"].includes(user.email.toLowerCase().trim());
}

export function validCommunityText(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" && value.trim().length >= min && value.trim().length <= max;
}
