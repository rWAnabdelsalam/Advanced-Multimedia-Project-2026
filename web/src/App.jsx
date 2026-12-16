// The app shell: keeps track of which screen is showing and holds the analysis result.
// Screens: "home" (landing) -> "upload" -> "processing" (OpenCV steps) -> "results"; "about" is reachable from the header.
import { useEffect, useState } from "react";
import Header from "./components/Header.jsx";
import Upload from "./screens/Upload.jsx";
import Processing from "./screens/Processing.jsx";
import Results from "./screens/Results.jsx";
import About from "./screens/About.jsx";
import Landing from "./screens/Landing.jsx";
import Auth from "./screens/Auth.jsx";
import Records from "./screens/Records.jsx";
import { getProfiles, session } from "./api.js";
import { applyLang, getLang, LangContext, saveLang } from "./i18n.js";

export default function App() {
  const [screen, setScreen] = useState("home"); // the landing page first
  const [result, setResult] = useState(null);
  const [email, setEmail] = useState(session.email()); // null = guest
  const [back, setBack] = useState("upload"); // where to go after signing in
  const [lang, setLangState] = useState(getLang()); // "en" or "ar"

  useEffect(() => applyLang(lang), [lang]);
  const setLang = (l) => { saveLang(l); setLangState(l); };

  // If the saved login is no longer valid, quietly switch to guest (api.js fires this event).
  useEffect(() => {
    const out = () => { setEmail(null); setScreen((s) => (s === "records" ? "auth" : s)); };
    window.addEventListener("lablingo-signout", out);
    if (session.token()) getProfiles().catch(() => {}); // check the login once when the app opens
    return () => window.removeEventListener("lablingo-signout", out);
  }, []);

  // Called by the Upload screen when the backend has answered.
  function handleResult(data) {
    setResult(data);
    setScreen("processing");
    window.scrollTo(0, 0);
  }

  // Go to another screen and start at the top of the page.
  function go(name) {
    setScreen(name);
    window.scrollTo(0, 0);
  }

  // Signed in (or out): remember it, then go where the user was heading.
  function signedIn() {
    setEmail(session.email());
    go(back);
  }

  function signOut() {
    session.clear();
    setEmail(null);
    startOver();
  }

  function startOver() {
    setResult(null);
    go("upload");
  }

  return (
    <LangContext.Provider value={{ lang, setLang }}>
    <div className={`min-h-screen ${lang === "ar" ? "font-arabic" : ""}`}>
      <Header screen={screen} email={email} onSignOut={signOut}
        onNavigate={(name) => { if (name === "auth") setBack("upload"); name === "upload" ? startOver() : go(name); }} />
      <main className={`mx-auto ${screen === "home" ? "max-w-5xl" : "max-w-3xl"} px-4 pb-16 pt-6 sm:px-6`}>
        {screen === "home" && <Landing onStart={() => go("upload")} />}
        {screen === "upload" && <Upload onResult={handleResult} />}
        {screen === "processing" && result && (
          <Processing result={result} onNext={() => go("results")} onRetake={startOver} />
        )}
        {screen === "results" && result && (
          <Results result={result} onUpdate={setResult} onBack={() => go("processing")} onNew={startOver}
            onSignIn={() => { setBack("results"); go("auth"); }} />
        )}
        {screen === "about" && <About />}
        {screen === "auth" && <Auth onDone={signedIn} />}
        {screen === "records" && email && <Records onAccountDeleted={signOut} />}
      </main>
    </div>
    </LangContext.Provider>
  );
}
