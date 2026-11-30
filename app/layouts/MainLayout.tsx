import { useEffect } from "react";
import { useSelector } from "react-redux";
import { Outlet } from "react-router";
import {
  DisclaimerBanner,
  Footer,
  Header,
  ImagesLoadMonitor,
  LoadingScreen,
  WhatsAppWidget,
} from "~/components";
import type { RootState } from "~/store";

export default function MainLayout() {
  const loading = useSelector((state: RootState) => state.loading.loading);

  // The loading overlay owns the viewport while visible. Dialogs keep their own
  // inline lock, which takes precedence over this class while they are open.
  useEffect(() => {
    document.documentElement.classList.toggle("is-scroll-locked", loading);

    return () => document.documentElement.classList.remove("is-scroll-locked");
  }, [loading]);

  return (
    <ImagesLoadMonitor className="min-h-screen flex flex-col bg-primary text-secondary selection:bg-side-2 selection:text-secondary">
      <Header />
      <main className={`grow w-full max-w-7xl mx-auto pt-18`}>
        <Outlet />
      </main>
      <Footer />
      <WhatsAppWidget />
      <DisclaimerBanner />
      <LoadingScreen open={loading} />
    </ImagesLoadMonitor>
  );
}
