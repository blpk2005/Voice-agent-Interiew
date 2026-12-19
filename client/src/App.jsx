import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import { InterviewProvider } from './context/InterviewContext';
import FeedbackPage from './pages/FeedbackPage';
import InterviewRoomPage from './pages/InterviewRoomPage';
import LandingPage from './pages/LandingPage';
import SetupPage from './pages/SetupPage';

export default function App() {
  return (
    <InterviewProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col">
          <Navbar />

          <main id="main-content" className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/setup" element={<SetupPage />} />
              <Route path="/interview" element={<InterviewRoomPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <footer
            className="py-6 text-center text-xs"
            style={{
              borderTop: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)'
            }}
          >
            VoicePrep — AI Voice Interview Preparation Platform
          </footer>
        </div>
      </BrowserRouter>
    </InterviewProvider>
  );
}
