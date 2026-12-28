import { useEffect } from "react";
import ShellApp from "../shell/App";
import { requestPersistentStorage } from "../shell/storage";
import { ErrorBoundary } from "./ErrorBoundary";

export default function App() {
  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  return (
    <ErrorBoundary>
      <ShellApp />
    </ErrorBoundary>
  );
}
