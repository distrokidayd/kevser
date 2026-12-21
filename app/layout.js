import {translationCreationEnabled} from "./lib/readingLanguage.mjs";
import { ClerkProvider } from "@clerk/nextjs";
import Navbar from "./components/Navbar";
import CreateProfile from "./components/CreateProfile";
import { LanguageProvider } from "./context/LanguageContext";
import {previewSealsOnly} from "./lib/sealPreview.mjs";

export const metadata = {
  title: "Kevser",
  description: "Publishing platform"
};

export default function RootLayout({ children }) {
  const trial=previewSealsOnly(process.env);
  return (
    <ClerkProvider>
      <html lang="tr">
        <body style={{ margin: 0, background: "black" }}>
          <LanguageProvider trial={trial} allowCreation={translationCreationEnabled(process.env.VERCEL_ENV)}>
            {!trial&&process.env.VERCEL_ENV!=="preview"&&<CreateProfile />}
            <Navbar />
            {children}
          </LanguageProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
