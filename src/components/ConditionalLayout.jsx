"use client";

import { usePathname } from "next/navigation";
import TopNavbar from "./commons/TopNavbar";
import Footer from "./commons/Footer";

export function ConditionalLayout({ children }) {
  const pathname = usePathname();

  // Pages that should NOT have header and footer
  const noHeaderFooterPages = [
    '/login',
    '/onboarding'
  ];

  // Check if pathname matches exact routes or starts with dashboard/widget
  const isDashboard = pathname?.startsWith('/dashboard');
  const isWidget = pathname?.startsWith("/widget");
  const isExcludedPage = noHeaderFooterPages.includes(pathname || '');

  const shouldShowHeaderFooter = !isDashboard && !isWidget && !isExcludedPage;

  return (
    <>
      {shouldShowHeaderFooter && <TopNavbar />}
      {children}
      {shouldShowHeaderFooter && <Footer />}
    </>
  );
}




