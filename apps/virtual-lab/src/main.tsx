import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AuthPage } from "./components/AuthPage";
import { AuthProvider, useAuth } from "./lib/auth";
import { LangProvider } from "./lib/lang";
import "./styles.css";

function Root() {
  const { status } = useAuth();
  if (status === "loading") return <div className="splash" aria-busy="true" />;
  return status === "in" ? <App /> : <AuthPage />;
}

createRoot(document.getElementById("root")!).render(
  <LangProvider>
    <AuthProvider>
      <Root />
    </AuthProvider>
  </LangProvider>,
);
