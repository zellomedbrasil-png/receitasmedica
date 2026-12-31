import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Ebook from "./pages/Ebook";
import IndexV2 from "./pages/IndexV2";
import Fralda from "./pages/Fralda";
import Funil from "./pages/Funil";
import Membros from "./pages/Membros";
import LandingV3 from "./pages/LandingV3";
import Pagamento from "./pages/Pagamento";
import Quiz from "./pages/Quiz";

import Legal from "./pages/Legal";
import NotFound from "./pages/NotFound";
import AvisoConsentimento from "./components/AvisoConsentimento";
import { NO_SUBDOMINIO } from "./app/base";

// App do paciente e painel da equipe: carregados só quando abertos.
const PacienteApp = lazy(() => import("./app/paciente/PacienteApp"));
const EquipeApp = lazy(() => import("./app/equipe/EquipeApp"));

// Em app.receitas.site só o app existe, aberto na raiz.
const SubdominioApp = () => (
  <Suspense fallback={null}>
    <Routes>
      <Route path="/equipe/*" element={<EquipeApp />} />
      <Route path="/*" element={<PacienteApp />} />
    </Routes>
  </Suspense>
);

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AvisoConsentimento />
        {NO_SUBDOMINIO ? (
          <SubdominioApp />
        ) : (
          <Routes>
            <Route path="/" element={<IndexV2 />} />
            <Route path="/fralda" element={<Fralda />} />
            <Route path="/funil" element={<Funil />} />
            <Route path="/ebook" element={<Ebook />} />
            <Route path="/membros" element={<Membros />} />
            <Route path="/sem-video" element={<IndexV2 video={false} />} />
            <Route path="/v3" element={<LandingV3 />} />
            <Route path="/v3-video" element={<LandingV3 video />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/pagamento" element={<Pagamento />} />
            <Route path="/privacidade" element={<Legal pagina="privacidade" />} />
            <Route path="/termos" element={<Legal pagina="termos" />} />
            <Route path="/reembolso" element={<Legal pagina="reembolso" />} />
            <Route
              path="/app/equipe/*"
              element={
                <Suspense fallback={null}>
                  <EquipeApp />
                </Suspense>
              }
            />
            <Route
              path="/app/*"
              element={
                <Suspense fallback={null}>
                  <PacienteApp />
                </Suspense>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
