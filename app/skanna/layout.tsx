import { redirect } from "next/navigation";
import { SKANNA_ENABLED } from "@/lib/skannaFlag";

export default function SkannaLayout({ children }: { children: React.ReactNode }) {
  if (!SKANNA_ENABLED) redirect("/hitta-kort");
  return <>{children}</>;
}
