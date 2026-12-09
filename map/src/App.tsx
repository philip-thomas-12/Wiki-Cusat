import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { CampusMap } from './components/Map/CampusMap';
import { AIAssistantWidget } from './components/Chat/AIAssistantWidget';
import { Navbar } from './components/Layout/Navbar';
import { InstitutionDetail } from './InstitutionDetail';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ProfilePage } from './pages/ProfilePage';
import './index.css';

function FullScreenMap() {
  return (
    <div className="full-screen-map-container">
      <Navbar />

      <div className="map-view-area">
        <CampusMap />
      </div>

      <AIAssistantWidget />
    </div>
  );
}

function App() {
  useEffect(() => {
    const client = supabase;
    if (!client) return;

    // Sync Supabase Auth session into local storage for the forum and chat components to use
    const syncUser = async () => {
      const { data: { session } } = await client.auth.getSession();
      if (session?.user) {
        const name = session.user.user_metadata?.full_name || session.user.email?.split('@')[0];
        localStorage.setItem('wiki_user_name', name || 'Campus User');
        localStorage.setItem('wiki_user_id', session.user.id);
      }
    };
    syncUser();

    // Listen for auth changes too (like login/logout from another tab)
    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const name = session.user.user_metadata?.full_name || session.user.email?.split('@')[0];
        localStorage.setItem('wiki_user_name', name || 'Campus User');
        localStorage.setItem('wiki_user_id', session.user.id);
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem('wiki_user_name');
        localStorage.removeItem('wiki_user_id');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/map" element={<FullScreenMap />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/profile/:id" element={<ProfilePage />} />
      <Route path="/institution/:id" element={<InstitutionDetail />} />
      {/* Guests land on the map: a demo should not start with a signup form. */}
      <Route path="/" element={<Navigate to="/map" replace />} />
    </Routes>
  );
}

export default App;
