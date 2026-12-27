import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function RegisterLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");
  return <>{children}</>;
}
