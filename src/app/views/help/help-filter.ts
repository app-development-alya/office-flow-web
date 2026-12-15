/** How each role is named in the user guide */
export const ROLE_LABELS: Record<string, string> = {
  superadmin: "Super admin",
  admin: "Admin",
  employee: "Employee",
  reviewadmin: "Review admin",
  accountingadmin: "Accounting admin",
  proadmin: "PRO admin",
  restrictedadmin: "Restricted admin",
  restrictedemployee: "Restricted employee",
  "hr&marketingadmin": "HR & marketing admin",
  marketingadmin: "Marketing admin",
};

const FOR_LINE = /^\s*<!--\s*for:\s*(.*?)\s*-->\s*$/;
const END_LINE = /^\s*<!--\s*end\s*-->\s*$/;

/**
 * Keeps the parts of a help document meant for this role.
 * A part wrapped in `<!-- for: role, role -->` ... `<!-- end -->` is shown
 * only to the roles listed; everything else is shown to everyone.
 * `{{role}}` becomes the role's name.
 */
export function guideForRole(markdown: string, role?: string | null): string {
  const me = (role ?? "").toLowerCase();
  let showing = true;
  const kept: string[] = [];
  for (const line of markdown.split("\n")) {
    const forLine = line.match(FOR_LINE);
    if (forLine) {
      showing = forLine[1]
        .split(",")
        .map((r) => r.trim().toLowerCase())
        .includes(me);
      continue;
    }
    if (END_LINE.test(line)) {
      showing = true;
      continue;
    }
    if (showing) kept.push(line);
  }
  return kept
    .join("\n")
    .replace(/\{\{role\}\}/g, ROLE_LABELS[me] ?? "a team member")
    .replace(/\n{3,}/g, "\n\n");
}
