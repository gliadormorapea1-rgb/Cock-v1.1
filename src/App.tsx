import React, { useEffect, useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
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

const AppShell: React.FC = () => {
  const { toast } = useApp();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="app-shell">
      <Header />
      <div className="workspace-body">
        <Sidebar />
        <main className="main-area">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/chapter/:slug" element={<ChapterPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/archive/:docId" element={<ArchiveDocPage />} />
            <Route path="/diagnosis" element={<DiagnosisPage />} />
            <Route path="/smart" element={<SmartSectionPage />} />
            <Route path="/assistant" element={<AssistantChatPage />} />
            <Route path="/programs" element={<ProgramsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/admin/images" element={<AdminImagesPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
          <Footer />
        </main>
      </div>

      <SearchModal />
      <ImageLightbox />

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
