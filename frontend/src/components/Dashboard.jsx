import React, { useState } from 'react';
import { BookOpen, MessageSquare, Compass, CheckSquare, Settings, AlertTriangle } from 'lucide-react';
import { MAFArchitectureCard } from './MAFPipelineVisualizer';

export default function Dashboard({
  selectedLanguage,
  setSelectedLanguage,
  level,
  setLevel,
  stats,
  apiKeyMissing,
  languages = []
}) {
  const [customLang, setCustomLang] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All');

  const handleCustomLangSubmit = (e) => {
    e.preventDefault();
    if (customLang.trim()) {
      setSelectedLanguage(customLang.trim());
      setCustomLang('');
    }
  };

  // Regions list for filtering
  const regions = [
    'All',
    'Europe',
    'East Asia',
    'South Asia',
    'Southeast Asia',
    'Middle East & Africa',
    'Americas & Europe'
  ];

  // Filter languages by region and search text
  const filteredLanguages = languages.filter((lang) => {
    const matchesSearch =
      lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (lang.native_name && lang.native_name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (selectedRegion === 'All') return matchesSearch;
    return matchesSearch && (lang.region && lang.region.includes(selectedRegion));
  });

  return (
    <div>
      <div className="hero-banner glass-panel">
        <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>
          Welcome to your AI Language Tutor
        </h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '600px' }}>
          Accelerate your fluency through interactive AI conversations, realistic roleplays, grammar audits, and CEFR progression powered by our <strong>Multi-Agent Framework (MAF)</strong>.
        </p>
      </div>

      {/* MAF Architecture Engine Card */}
      <MAFArchitectureCard />

      {apiKeyMissing && (
        <div className="api-warning-banner">
          <AlertTriangle className="text-accent-error" style={{ width: '28px', height: '28px', flexShrink: 0 }} />
          <div>
            <h4 style={{ color: '#FFA5B5', fontWeight: 600, marginBottom: '2px' }}>Gemini API Key Missing</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              AI features will be disabled. To enable them, create a <strong>.env</strong> file in your <strong>backend/</strong> directory with <strong>GEMINI_API_KEY=your_key</strong> and restart the backend.
            </p>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          {/* Preset Languages Selection */}
          <div className="glass-panel" style={{ padding: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Compass className="nav-icon" style={{ color: 'var(--primary)' }} />
                Choose a World Language ({filteredLanguages.length} Available)
              </h3>

              {/* Instant Search Bar */}
              <div style={{ minWidth: '220px', flexGrow: 1, maxWidth: '340px' }}>
                <input
                  type="text"
                  placeholder="Search language or native script..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="text-input"
                  style={{ width: '100%', padding: '8px 14px', fontSize: '13px' }}
                />
              </div>
            </div>

            {/* Region Filter Tabs */}
            <div className="language-region-filters">
              {regions.map(r => (
                <button
                  key={r}
                  type="button"
                  className={`region-pill ${selectedRegion === r ? 'active' : ''}`}
                  onClick={() => setSelectedRegion(r)}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* World Languages Grid */}
            <div className="world-languages-grid">
              {filteredLanguages.map((lang) => {
                const isSelected = selectedLanguage === lang.name;
                return (
                  <div
                    key={lang.code || lang.name}
                    className={`glass-panel world-lang-card ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedLanguage(lang.name)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="preset-flag">{lang.flag}</span>
                      <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <span className="world-lang-name">{lang.name}</span>
                        {lang.native_name && (
                          <span className="world-lang-native">{lang.native_name}</span>
                        )}
                      </div>
                    </div>

                    <div className="world-lang-footer">
                      {lang.speakers && (
                        <span className="world-lang-speakers">{lang.speakers}</span>
                      )}
                      {lang.greeting && (
                        <span className="world-lang-greeting">"{lang.greeting}"</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Custom Language input */}
            <form onSubmit={handleCustomLangSubmit} style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
              <input
                type="text"
                placeholder="Or type another world language or dialect..."
                value={customLang}
                onChange={(e) => setCustomLang(e.target.value)}
                className="text-input"
                style={{ flexGrow: 1 }}
              />
              <button type="submit" className="btn btn-primary">
                Learn
              </button>
            </form>
          </div>

          {/* Level Settings */}
          <div className="glass-panel" style={{ padding: '30px' }}>
            <h3 style={{ fontSize: '20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Settings className="nav-icon" style={{ color: 'var(--secondary)' }} />
              Difficulty & Proficiency
            </h3>

            <div className="form-group">
              <label className="form-label">Current Level</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                  <button
                    key={lvl}
                    className={`btn ${level === lvl ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setLevel(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: '16px', fontSize: '13px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
              {level === 'Beginner' && "🟢 Tutor will use basic vocabulary, short sentences, and slow clear phrasing. Focus on fundamental grammar."}
              {level === 'Intermediate' && "🟡 Tutor will use native sentence structure but avoid highly complex idioms. Focus on expanding vocabulary and complex tenses."}
              {level === 'Advanced' && "🔴 Tutor will speak as a native speed, utilizing full tenses, cultural nuances, and idioms. Push yourself with complex replies."}
            </div>
          </div>
        </div>

        {/* User Stats/Progress */}
        <div className="glass-panel" style={{ padding: '30px', height: 'fit-content' }}>
          <h3 style={{ fontSize: '20px', marginBottom: '24px' }}>Your Progress</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(124, 58, 237, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#C084FC', flexShrink: 0 }}>
                <MessageSquare style={{ width: '20px', height: '20px' }} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)' }}>Chat Messages</span>
                <span style={{ fontSize: '20px', fontWeight: 700 }}>{stats.messagesSent || 0}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22D3EE', flexShrink: 0 }}>
                <Compass style={{ width: '20px', height: '20px' }} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)' }}>Roleplays Completed</span>
                <span style={{ fontSize: '20px', fontWeight: 700 }}>{stats.roleplaysCompleted || 0}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34D399', flexShrink: 0 }}>
                <BookOpen style={{ width: '20px', height: '20px' }} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)' }}>Words Learned</span>
                <span style={{ fontSize: '20px', fontWeight: 700 }}>{stats.vocabLearned || 0}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FB7185', flexShrink: 0 }}>
                <CheckSquare style={{ width: '20px', height: '20px' }} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)' }}>Grammar Quizzes</span>
                <span style={{ fontSize: '20px', fontWeight: 700 }}>{stats.quizzesCompleted || 0}</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '30px', padding: '16px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Language Target</span>
            {(() => {
              const current = languages.find(l => l.name === selectedLanguage);
              return (
                <div>
                  <div style={{ fontSize: '24px', marginBottom: '4px' }}>{current?.flag || '🌐'}</div>
                  <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--secondary)' }}>
                    {selectedLanguage} {current?.native_name ? `(${current.native_name})` : ''}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '6px' }}>
                    <span style={{ fontSize: '11px', padding: '2px 8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', color: 'var(--text-primary)' }}>
                      {level}
                    </span>
                    {current?.speakers && (
                      <span style={{ fontSize: '11px', padding: '2px 8px', background: 'rgba(56,189,248,0.12)', color: '#38bdf8', borderRadius: '4px' }}>
                        {current.speakers}
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
