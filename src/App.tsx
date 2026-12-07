import { useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SchoolProvider, useSchool } from "@/contexts/SchoolContext";
import { shouldStartOnElisaAgenda } from "@/lib/elisa-access";
import { Layout } from "@/components/Layout";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import Students from "./pages/Students";
import Attendance from "./pages/Attendance";
import Reports from "./pages/Reports";
import Completed from "./pages/Completed";
import Birthdays from "./pages/Birthdays";
import TrialLessons from "./pages/TrialLessons";
import ElisaTrials from "./pages/ElisaTrials";
import Finalizing from "./pages/Finalizing";
import Vanderlei from "./pages/Vanderlei";
import Amanda from "./pages/Amanda";
import Rescue from "./pages/Rescue";
import ConsecutiveAbsences from "./pages/ConsecutiveAbsences";
import MissingPhones from "./pages/MissingPhones";
import StudentsByStartPeriod from "./pages/StudentsByStartPeriod";
import OAuthConsent from "./pages/OAuthConsent";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function AppRoutes() {
  const { user, loading, displayName, isProfessor, canAccessTrialLessons, canAccessElisaAgenda } = useAuth();
  const { schoolId, loading: schoolLoading } = useSchool();
  const location = useLocation();
  const navigate = useNavigate();
  const elisaEntryUser = useRef<string | null>(null);
  const isConsentRoute = location.pathname === "/.lovable/oauth/consent";

  useEffect(() => {
    if (!user) {
      elisaEntryUser.current = null;
      return;
    }
    if (isConsentRoute || !shouldStartOnElisaAgenda(displayName) || !canAccessElisaAgenda) return;
    if (elisaEntryUser.current === user.id) return;

    elisaEntryUser.current = user.id;
    if (location.pathname !== "/experimentais-elisa") {
      navigate("/experimentais-elisa", { replace: true });
    }
  }, [user, displayName, canAccessElisaAgenda, isConsentRoute, location.pathname, navigate]);

  if (loading || schoolLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  // OAuth consent route: only requires an authenticated session (no school gate).
  // If unauthenticated, render Login; after sign-in the URL is preserved so we land back here.
  if (isConsentRoute) {
    if (!user) return <Login />;
    return <OAuthConsent />;
  }

  // Require both authentication AND school selection
  if (!user || !schoolId) {
    return <Login />;
  }

  // Professor role: only Chamada is accessible
  if (isProfessor) {
    return (
      <Layout>
        <Routes>
          <Route path="/chamada" element={<Attendance />} />
          <Route path="/aniversariantes" element={<Birthdays />} />
          {canAccessTrialLessons && <Route path="/experimentais" element={<TrialLessons />} />}
          <Route path="*" element={<Attendance />} />
        </Routes>
      </Layout>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/alunos" element={<Students />} />
        <Route path="/chamada" element={<Attendance />} />
        <Route path="/relatorios" element={<Reports />} />
        <Route path="/finalizados" element={<Completed />} />
        <Route path="/aniversariantes" element={<Birthdays />} />
        <Route path="/experimentais" element={<TrialLessons />} />
        {canAccessElisaAgenda && <Route path="/experimentais-elisa" element={<ElisaTrials />} />}
        <Route path="/finalizando" element={<Finalizing />} />
        <Route path="/professor-vanderlei" element={<Vanderlei />} />
        <Route path="/profa-amanda" element={<Amanda />} />
        <Route path="/resgate" element={<Rescue />} />
        <Route path="/faltas-consecutivas" element={<ConsecutiveAbsences />} />
        <Route path="/sem-telefone" element={<MissingPhones />} />
        <Route path="/alunos-por-periodo" element={<StudentsByStartPeriod />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <SchoolProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </SchoolProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
