import React, { useEffect, useState } from 'react';
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUp, Bot } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { ImageLightbox } from './components/ImageLightbox';
import { HomePage } from './pages/HomePage';
import { ChapterPage } from './pages/ChapterPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { SearchPage } from './pages/SearchPage';
import { AdminImagesPage } from './pages/AdminImagesPage';
import { LibraryPage } from './pages/LibraryPage';
import { ArchivePage } from './pages/ArchivePage';
import { ArchiveDocPage } from './pages/ArchiveDocPage';
import { DiagnosisPage } from './pages/DiagnosisPage';
import { ProgramsPage } from './pages/ProgramsPage';
import { SmartSectionPage } from './pages/SmartSectionPage';
import { AssistantChatPage } from './pages/AssistantChatPage';
import { LearningStudioPage } from './pages/LearningStudioPage';
import { FeedFormulationPage } from './pages/FeedFormulationPage';
import { SpecialtySelectorPage } from './pages/SpecialtySelectorPage';
import { LivestockPage } from './pages/LivestockPage';
import LivestockArchivePage from './pages/LivestockArchivePage';
import LivestockArchiveDocPage from './pages/LivestockArchiveDocPage';
import { ScientificUpdatesPage } from './pages/ScientificUpdatesPage';
import { DiseaseAtlasPage } from './pages/DiseaseAtlasPage';
import { VetImageRepositoryPage } from './pages/VetImageRepositoryPage';
import { VetImageCasePage } from './pages/VetImageCasePage';
import { VetImageAdminPage } from './pages/VetImageAdminPage';
import './styles/scientific-updates.css';

const AppShell: React.FC = () => {
  const { toast } = useApp();
  const location = useLocation();
  const isLivestock = location.pathname.startsWith('/livestock');
  const isHome = location.pathname === '/';
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="app-shell">
      <style>{`
        @keyframes assistant-float {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-7px) scale(1.035); }
        }
        @keyframes assistant-pulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, .42); }
          70% { box-shadow: 0 0 0 13px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
        .floating-assistant-link {
          position: fixed;
          right: max(22px, env(safe-area-inset-right));
          bottom: max(24px, env(safe-area-inset-bottom));
          z-index: 1200;
          width: 62px;
          height: 62px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: #fff;
          background: linear-gradient(145deg, #10b981, #087f69);
          border: 2px solid rgba(255,255,255,.88);
          box-shadow: 0 8px 26px rgba(5, 150, 105, .38);
          text-decoration: none;
          animation: assistant-float 2.8s ease-in-out infinite, assistant-pulse 2.2s ease-out infinite;
          transition: transform .2s ease, filter .2s ease;
        }
        .floating-assistant-link:hover {
          filter: brightness(1.08);
          transform: scale(1.1);
          animation-play-state: paused;
        }
        .floating-assistant-label {
          position: absolute;
          right: 72px;
          white-space: nowrap;
          padding: 8px 12px;
          border-radius: 999px;
          color: #fff;
          background: #123b32;
          font-size: 12px;
          font-weight: 800;
          box-shadow: 0 4px 16px rgba(0,0,0,.18);
          opacity: 0;
          transform: translateX(6px);
          transition: opacity .2s ease, transform .2s ease;
          pointer-events: none;
        }
        .floating-assistant-link:hover .floating-assistant-label,
        .floating-assistant-link:focus-visible .floating-assistant-label {
          opacity: 1;
          transform: translateX(0);
        }
        .floating-assistant-link:focus-visible {
          outline: 3px solid #fbbf24;
          outline-offset: 4px;
        }
        @media (max-width: 600px) {
          .floating-assistant-link { width: 56px; height: 56px; right: 16px; bottom: 18px; }
          .floating-assistant-label { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .floating-assistant-link { animation: none; }
        }
      `}</style>
      <Header />
      <div className="workspace-body">
        <Sidebar />
        <main className="main-area">
          <Routes>
            <Route path="/" element={<SpecialtySelectorPage />} />
            <Route path="/poultry" element={<HomePage />} />
            <Route path="/livestock" element={<LivestockPage />} />
            <Route path="/poultry/diseases" element={<DiseaseAtlasPage />} />
            <Route path="/poultry/diseases/:id" element={<DiseaseAtlasPage />} />
            <Route path="/livestock/diseases" element={<DiseaseAtlasPage />} />
            <Route path="/livestock/diseases/:id" element={<DiseaseAtlasPage />} />
            <Route path="/livestock/library" element={<LivestockPage initialTab="library" />} />
            <Route path="/livestock/archive" element={<LivestockArchivePage />} />
            <Route path="/livestock/archive/:docId" element={<LivestockArchiveDocPage />} />
            <Route path="/livestock/favorites" element={<FavoritesPage domain="livestock" />} />
            <Route path="/chapter/:slug" element={<ChapterPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/archive/:docId" element={<ArchiveDocPage />} />
            <Route path="/diagnosis" element={<DiagnosisPage />} />
            <Route path="/smart" element={<SmartSectionPage />} />
            <Route path="/assistant" element={<AssistantChatPage />} />
            <Route path="/studio" element={<LearningStudioPage />} />
            <Route path="/feed-formulation" element={<FeedFormulationPage />} />
            <Route path="/programs" element={<ProgramsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/image-database" element={<VetImageRepositoryPage />} />
            <Route path="/image-database/case/:caseId" element={<VetImageCasePage />} />
            <Route path="/admin/image-database" element={<VetImageAdminPage />} />
            <Route path="/admin/images" element={<AdminImagesPage />} />
            <Route path="/admin/scientific-updates" element={<ScientificUpdatesPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
          <Footer />
        </main>
      </div>

      <SearchModal />
      <ImageLightbox />

      {!isLivestock && !isHome && <Link
          to="/assistant"
          className="floating-assistant-link"
          aria-label="افتح المساعد الذكي للدواجن"
          title="اسأل مساعد الدواجن AI"
        >
          <span className="floating-assistant-label">اسأل مساعد الدواجن AI</span>
          <Bot size={29} strokeWidth={2.2} />
      </Link>}

      {showTop && (
        <button
          type="button"
          className="scroll-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="العودة لأعلى الصفحة"
          title="العودة لأعلى الصفحة"
        >
          <ArrowUp size={20} />
        </button>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <HashRouter>
    <AppProvider>
      <AppShell />
    </AppProvider>
  </HashRouter>
);

export default App;
