import "./globals.css";
import TopNavbar from "../components/commons/TopNavbar";
import Footer from "../components/commons/Footer";
import { ConditionalLayout } from "../components/ConditionalLayout";

export default function RootLayout({ children }) {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

  return (
      <html lang="en">
      <body>
        <ConditionalLayout>
          {children}
        </ConditionalLayout>
        {/* <!-- EXORA Chatbot Integration Script --> */}
        <script src="http://localhost:8000/static/config.js" defer></script>
        <script
          src="http://localhost:8000/static/widget.js"
          data-client-id="549cebc4-fb01-4fd4-910d-78c348a87058"
          defer
        ></script>
      </body>
    </html>

  );
}
