import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  MessageSquare, 
  BookOpen, 
  CheckSquare, 
  LayoutDashboard,
  Globe
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import AITutorChat from './components/AITutorChat';
import Roleplays from './components/Roleplays';
import Flashcards from './components/Flashcards';
import GrammarHub from './components/GrammarHub';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedLanguage, setSelectedLanguage] = useState('Spanish');
  const [level, setLevel] = useState('Beginner');
  const [languages, setLanguages] = useState([]);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  
  // Persistent user stats
  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem('polyglot_stats');
    return saved ? JSON.parse(saved) : {
      messagesSent: 0,
      roleplaysCompleted: 0,
      vocabLearned: 0,
      quizzesCompleted: 0
    };
  });

  // Persistent chat history
  const [chatHistory, setChatHistory] = useState(() => {
    const saved = localStorage.getItem('polyglot_chat_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Fetch suggested languages from backend and check API key status
  useEffect(() => {
    const initApp = async () => {
      try {
        const [langRes, statusRes] = await Promise.all([
          fetch('/api/languages'),
          fetch('/api/status').catch(() => null)
        ]);
        if (langRes.ok) {
          const data = await langRes.json();
          setLanguages(data);
        } else if (langRes.status === 401) {
          setApiKeyMissing(true);
        }
        if (statusRes && statusRes.ok) {
          const statusData = await statusRes.json();
          setApiKeyMissing(!statusData.api_key_configured);
        }
      } catch (e) {
        console.error("Backend not running or offline", e);
        // Default languages fallback for frontend testing if backend is offline
        setLanguages([
          {"code": "es", "name": "Spanish", "flag": "🇪🇸"},
          {"code": "fr", "name": "French", "flag": "🇫🇷"},
          {"code": "de", "name": "German", "flag": "🇩🇪"},
          {"code": "ja", "name": "Japanese", "flag": "🇯🇵"},
          {"code": "zh", "name": "Mandarin", "flag": "🇨🇳"}
        ]);
      }
    };
    initApp();
  }, []);

  // Sync Stats to LocalStorage
  useEffect(() => {
    localStorage.setItem('polyglot_stats', JSON.stringify(stats));
  }, [stats]);

  // Sync Chat History to LocalStorage
  useEffect(() => {
    localStorage.setItem('polyglot_chat_history', JSON.stringify(chatHistory));
  }, [chatHistory]);

  const incrementStat = (key, value = 1) => {
    setStats(prev => ({
      ...prev,
      [key]: prev[key] + value
    }));
  };

  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
  };

  // Check if API key is missing on fetch request intercepts
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        const requestUrl = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
        if (response.status === 401) {
          setApiKeyMissing(true);
        } else if (
          response.ok &&
          (requestUrl.includes('/api/flashcards') || requestUrl.includes('/api/grammar'))
        ) {
          setApiKeyMissing(false);
        }
        return response;
      } catch (error) {
        return Promise.reject(error);
      }
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar glass-panel" style={{ borderRadius: '0px 16px 16px 0px' }}>
        <div className="brand">
          <div className="brand-icon">
            <Globe style={{ width: '22px', height: '22px' }} />
          </div>
          <span className="brand-text">Polyglot.AI</span>
        </div>

        <nav className="nav-links">
          <div 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleTabChange('dashboard')}
          >
            <LayoutDashboard className="nav-icon" />
            Dashboard
          </div>

          <div 
            className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => handleTabChange('chat')}
          >
            <MessageSquare className="nav-icon" />
            AI Tutor Chat
          </div>

          <div 
            className={`nav-item ${activeTab === 'roleplays' ? 'active' : ''}`}
            onClick={() => handleTabChange('roleplays')}
          >
            <Compass className="nav-icon" />
            Roleplays
          </div>

          <div 
            className={`nav-item ${activeTab === 'flashcards' ? 'active' : ''}`}
            onClick={() => handleTabChange('flashcards')}
          >
            <BookOpen className="nav-icon" />
            Flashcards
          </div>

          <div 
            className={`nav-item ${activeTab === 'grammar' ? 'active' : ''}`}
            onClick={() => handleTabChange('grammar')}
          >
            <CheckSquare className="nav-icon" />
            Grammar Hub
          </div>
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>LEARNING TARGET</span>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {selectedLanguage}
              <span style={{ fontSize: '11px', padding: '2px 6px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                {level}
              </span>
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard 
            selectedLanguage={selectedLanguage}
            setSelectedLanguage={setSelectedLanguage}
            level={level}
            setLevel={setLevel}
            stats={stats}
            apiKeyMissing={apiKeyMissing}
            languages={languages}
          />
        )}

        {activeTab === 'chat' && (
          <AITutorChat 
            selectedLanguage={selectedLanguage}
            level={level}
            chatHistory={chatHistory}
            setChatHistory={setChatHistory}
            incrementStat={incrementStat}
          />
        )}

        {activeTab === 'roleplays' && (
          <Roleplays 
            key={selectedLanguage}
            selectedLanguage={selectedLanguage}
            incrementStat={incrementStat}
          />
        )}

        {activeTab === 'flashcards' && (
          <Flashcards 
            key={selectedLanguage}
            selectedLanguage={selectedLanguage}
            level={level}
            incrementStat={incrementStat}
          />
        )}

        {activeTab === 'grammar' && (
          <GrammarHub 
            key={`${selectedLanguage}-${level}`}
            selectedLanguage={selectedLanguage}
            level={level}
            incrementStat={incrementStat}
          />
        )}
      </main>
    </div>
  );
}
