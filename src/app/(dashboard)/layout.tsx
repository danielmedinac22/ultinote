import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { KeyboardHandler } from "@/components/layout/keyboard-handler";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-4 pb-20 lg:pb-4 min-w-0">
          {children}
        </main>
      </div>
      <MobileNav />
      <KeyboardHandler />
    </div>
  );
}
