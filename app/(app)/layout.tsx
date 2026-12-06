import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { CommandPalette } from "@/features/search/components/command-palette";
import { ToastProvider } from "@/components/ui/toast";
import { PreferencesProvider } from "@/features/settings/preferences-provider";
import { getPreferences } from "@/features/settings/prefs";
import { GlobalShortcuts } from "@/features/productivity/global-shortcuts";
import { QuickCapture } from "@/features/productivity/quick-capture";
import { BrowserNotificationsBridge } from "@/features/notifications/components/browser-notifications";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const preferences = getPreferences();
  const showQuickCapture = preferences.productivity.showQuickCapture;

  return (
    <PreferencesProvider preferences={preferences}>
      <ToastProvider>
        <div className="min-h-screen bg-background">
          <div className="flex min-h-screen">
            <AppSidebar />
            <CommandPalette />
            <GlobalShortcuts />
            {showQuickCapture ? <QuickCapture /> : null}
            <BrowserNotificationsBridge />
            <div className="flex min-w-0 flex-1 flex-col">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
              >
                Pular para o conteúdo
              </a>
              <MobileNav />
              <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-6 lg:px-8 focus:outline-none">
                <div className="mx-auto w-full max-w-7xl">{children}</div>
              </main>
            </div>
          </div>
        </div>
      </ToastProvider>
    </PreferencesProvider>
  );
}
