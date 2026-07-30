/**
 * Serves as the main entry point for the Memory Gardens application.
 *
 * Initializes application-wide authentication and routes users to the
 * appropriate interface, including the landing page, garden, administrative
 * panel, or testing dashboard based on their authentication state and the
 * current browser path.
 *
 * @packageDocumentation
*/

import { AuthProvider, useAuth } from "./context/AuthContext";
import { Landing } from "./components/Landing";
import { Garden } from "./components/Garden";
import { AdminPage } from "./components/AdminPage";
import { TestPage } from "./components/TestPage";
import { LoadingScreen } from "./components/LoadingScreen";

/**
 * Selects the page displayed by the application based on the user's
 * authentication state and the current browser path.
 *
 * Authenticated users are routed to the appropriate application interface,
 * while unauthenticated users are presented with the landing page. A loading
 * screen is displayed while the authentication state is being determined.
 *
 * @returns The loading screen, landing page, administrative page, testing
 * page, or main garden interface.
*/

function AppContent() {
  const { user, loading, signInWithGoogle } = useAuth();
  const path = window.location.pathname;

  if (loading) return <LoadingScreen />;
  if (!user) return <Landing onEnter={signInWithGoogle} />;

  if (path === "/admin") return <AdminPage />;
  if (path === "/tests") return <TestPage />;
  return <Garden />;
}

/**
 * Root component for the Memory Gardens application.
 *
 * Wraps the application in the {@link AuthProvider} so that all child
 * components have access to authentication state and actions.
 *
 * @returns The complete Memory Gardens React application.
*/

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}