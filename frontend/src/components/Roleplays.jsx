import React, { useState, useEffect, useRef } from 'react';
import { Compass, Send, Volume2, Globe, ArrowLeft, CheckCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import { MAFInspectorButton, MAFInspectorModal } from './MAFPipelineVisualizer';
import { LANG_LOCALE_MAP, DEFAULT_SCENARIO } from '../utils/languages';

export default function Roleplays({ 
  selectedLanguage, 
  incrementStat 
}) {
  const [scenarios, setScenarios] = useState([]);
  const [activeScenario, setActiveScenario] = useState(null);
  const [roleplayHistory, setRoleplayHistory] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [goals, setGoals] = useState([]);
  const [completed, setCompleted] = useState(false);
  const [playingMsgIndex, setPlayingMsgIndex] = useState(null);
  const [showTranslations, setShowTranslations] = useState({});
  const [activeMafModalData, setActiveMafModalData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const messagesEndRef = useRef(null);

  // Fetch scenarios for current language on mount
  useEffect(() => {
    let cancelled = false;
    const loadScenarios = async () => {
      try {
        const response = await fetch(`/api/roleplays?language=${encodeURIComponent(selectedLanguage)}`);
        if (response.ok && !cancelled) {
          const data = await response.json();
          setScenarios(data);
        }
      } catch (e) {
        console.error("Failed to load scenarios", e);
      }
    };
    loadScenarios();
    return () => {
      cancelled = true;
    };
  }, [selectedLanguage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roleplayHistory, loading]);

  const startScenario = (scenario) => {
    setActiveScenario(scenario);
    setRoleplayHistory([]);
    setCompleted(false);
    
    // Set initial target goals
    setGoals(scenario.goals.map(g => ({ goal_text: g, completed: false })));
    
    // Send starter system trigger implicitly to get the character to speak first
    triggerStarterMsg(scenario);
  };

  const triggerStarterMsg = async (scenario) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/roleplay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_language: selectedLanguage,
          scenario_id: scenario.id,
          history: [],
          message: "Greetings, let's start our roleplay conversation."
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setRoleplayHistory([{
          role: 'model',
          content: JSON.stringify(data)
        }]);
        
        if (data.goals_status) {
          setGoals(data.goals_status);
        }
      } else {
        const err = await response.json().catch(() => ({}));
        setErrorMsg(err.detail || 'Failed to start roleplay session.');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Could not reach the backend server. Please make sure the FastAPI backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (textToSend) => {
    if (!textToSend.trim() || loading || completed) return;

    const userMsg = { role: 'user', content: textToSend };
    const updatedHistory = [...roleplayHistory, userMsg];
    setRoleplayHistory(updatedHistory);
    setInputMsg('');
    setLoading(true);
    setErrorMsg('');

    try {
      const response = await fetch('/api/roleplay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_language: selectedLanguage,
          scenario_id: activeScenario.id,
          history: roleplayHistory,
          message: textToSend
        })
      });

      if (response.ok) {
        const data = await response.json();
        setRoleplayHistory(prev => [...prev, {
          role: 'model',
          content: JSON.stringify(data)
        }]);

        if (data.goals_status) {
          setGoals(data.goals_status);
        }

        if (data.scenario_completed && !completed) {
          setCompleted(true);
          incrementStat('roleplaysCompleted');
        }
      } else {
        const err = await response.json().catch(() => ({}));
        setErrorMsg(err.detail || 'Failed to get roleplay response.');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Network error communicating with backend.');
    } finally {
      setLoading(false);
    }
  };

  const speak = (text, index) => {
    if ('speechSynthesis' in window) {
      if (playingMsgIndex === index) {
        window.speechSynthesis.cancel();
        setPlayingMsgIndex(null);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = LANG_LOCALE_MAP[selectedLanguage] || 'en-US';
      utterance.onend = () => setPlayingMsgIndex(null);
      setPlayingMsgIndex(index);
      window.speechSynthesis.speak(utterance);
    }
  };

  const toggleTranslation = (index) => {
    setShowTranslations(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const renderMessage = (msg, index) => {
    if (msg.role === 'user') {
      return (
        <div key={index} className="message-wrapper user">
          <span className="message-sender">You</span>
          <div className="message-bubble">{msg.content}</div>
        </div>
      );
    }

    let parsed = {};
    try {
      parsed = JSON.parse(msg.content);
    } catch {
      return (
        <div key={index} className="message-wrapper model">
          <span className="message-sender">{activeScenario?.character_name}</span>
          <div className="message-bubble">{msg.content}</div>
        </div>
      );
    }

    const { character_message, translation, corrections } = parsed;

    return (
      <div key={index} className="message-wrapper model">
        <span className="message-sender">{activeScenario?.character_name}</span>
        <div className="message-bubble">
          <div>{character_message}</div>
          {showTranslations[index] && translation && (
            <div className="message-translation">{translation}</div>
          )}

          {corrections && corrections.length > 0 && (
            <div className="corrections-container" style={{ marginTop: '8px' }}>
              <div className="corrections-header">Grammar Corrections</div>
              <div className="corrections-body" style={{ padding: '8px 12px', fontSize: '13px' }}>
                {corrections.map((c, i) => (
                  <div key={i} style={{ marginBottom: '4px' }}>
                    <span className="correction-original">{c.original}</span> → <span className="correction-corrected">{c.corrected}</span>
                    {c.explanation && <div style={{ fontSize: '12px', opacity: 0.8 }}>{c.explanation}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="message-actions">
            <button 
              className={`btn btn-secondary btn-icon-only ${playingMsgIndex === index ? 'tts-playing' : ''}`}
              style={{ width: '28px', height: '28px' }}
              onClick={() => speak(character_message, index)}
            >
              <Volume2 style={{ width: '14px', height: '14px' }} />
            </button>
            <button 
              className="btn btn-secondary btn-icon-only"
              style={{ width: '28px', height: '28px' }}
              onClick={() => toggleTranslation(index)}
              title="Toggle Translation"
            >
              <Globe style={{ width: '14px', height: '14px' }} />
            </button>

            {parsed.maf && (
              <MAFInspectorButton 
                mafData={parsed.maf} 
                onClick={() => setActiveMafModalData(parsed.maf)} 
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  const getLastSuggestions = () => {
    if (roleplayHistory.length === 0) return [];
    const lastMsg = roleplayHistory[roleplayHistory.length - 1];
    if (lastMsg.role === 'user') return [];
    try {
      const data = JSON.parse(lastMsg.content);
      return data.suggestions || [];
    } catch {
      return [];
    }
  };

  const currentSuggestions = getLastSuggestions();

  if (activeScenario) {
    return (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '30px', height: 'calc(100vh - 120px)' }}>
          {/* Left Side: Conversational Space */}
          <div className="glass-panel chat-window" style={{ height: '100%' }}>
            <div className="chat-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button 
                  className="btn btn-secondary btn-icon-only"
                  style={{ width: '32px', height: '32px' }}
                  onClick={() => setActiveScenario(null)}
                >
                  <ArrowLeft style={{ width: '16px', height: '16px' }} />
                </button>
                <div>
                  <h3 style={{ fontSize: '16px' }}>{activeScenario.title}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Speaking with: {activeScenario.character_name}
                  </span>
                </div>
              </div>
              {completed && <span className="stat-badge" style={{ background: 'var(--accent-success-bg)', color: 'var(--accent-success)' }}>Completed</span>}
            </div>

            {errorMsg && (
              <div className="api-warning-banner" style={{ margin: '12px 16px 0' }}>
                <AlertTriangle className="text-accent-error" style={{ width: '20px', height: '20px', flexShrink: 0 }} />
                <span style={{ fontSize: '13px', color: '#FFA5B5' }}>{errorMsg}</span>
              </div>
            )}

            <div className="chat-messages">
              {roleplayHistory.map((msg, idx) => renderMessage(msg, idx))}
              
              {loading && (
                <div className="message-wrapper model">
                  <span className="message-sender">{activeScenario.character_name}</span>
                  <div className="message-bubble" style={{ width: 'fit-content' }}>
                    <div className="typing-indicator">
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                    </div>
                  </div>
                </div>
              )}
              
              {completed && (
                <div className="glass-panel" style={{ padding: '24px', border: '1px solid var(--accent-success)', background: 'rgba(16, 185, 129, 0.05)', textAlign: 'center', margin: '20px 0' }}>
                  <CheckCircle style={{ width: '40px', height: '40px', color: 'var(--accent-success)', margin: '0 auto 12px' }} />
                  <h4 style={{ color: 'white', marginBottom: '4px' }}>Congratulations! Scenario Completed</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    You successfully cleared all conversation goals for this roleplay challenge.
                  </p>
                  <button 
                    className="btn btn-secondary" 
                    style={{ marginTop: '16px' }}
                    onClick={() => setActiveScenario(null)}
                  >
                    Return to Scenarios
                  </button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {!loading && !completed && currentSuggestions.length > 0 && (
              <div className="suggestions-container">
                {currentSuggestions.map((sug, idx) => (
                  <button 
                    key={idx} 
                    className="suggestion-chip"
                    onClick={() => handleSend(sug)}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}

            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(inputMsg); }}
              className="chat-input-area"
            >
              <input
                type="text"
                className="text-input"
                placeholder={completed ? "Scenario completed!" : `Reply to ${activeScenario.character_name}...`}
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                disabled={loading || completed}
                style={{ flexGrow: 1 }}
              />
              <button 
                type="submit" 
                className="btn btn-primary btn-icon-only"
                disabled={loading || completed || !inputMsg.trim()}
              >
                <Send style={{ width: '18px', height: '18px' }} />
              </button>
            </form>
          </div>

          {/* Right Side: Scenario Goals Checklist */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h4 style={{ fontSize: '15px', color: 'var(--text-primary)', marginBottom: '8px' }}>Scenario Mission</h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {activeScenario.description}
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '24px', flexGrow: 1 }}>
              <h4 style={{ fontSize: '15px', color: 'var(--text-primary)', marginBottom: '16px' }}>Conversation Goals</h4>
              <div className="goal-checklist">
                {goals.map((g, idx) => (
                  <div key={idx} className={`goal-item ${g.completed ? 'completed' : ''}`}>
                    <div className="checkbox-circle">
                      {g.completed && <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-success)' }} />}
                    </div>
                    <span>{g.goal_text}</span>
                  </div>
                ))}
              </div>
              
              <button 
                className="btn btn-secondary" 
                style={{ width: '100%', marginTop: '30px', gap: '6px' }}
                onClick={() => startScenario(activeScenario)}
              >
                <RefreshCw style={{ width: '14px', height: '14px' }} />
                Restart Roleplay
              </button>
            </div>
          </div>
        </div>

        {/* MAF Inspector Modal */}
        <MAFInspectorModal 
          mafData={activeMafModalData}
          isOpen={Boolean(activeMafModalData)}
          onClose={() => setActiveMafModalData(null)}
        />
      </>
    );
  }

  return (
    <div>
      <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>Roleplay Scenarios</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
        Practice {selectedLanguage} in real-world scenarios. The AI actor will respond back and evaluate your target objectives.
      </p>

      {scenarios.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Compass style={{ width: '48px', height: '48px', color: 'var(--primary)', margin: '0 auto 16px' }} />
          <h3>No Scenarios Available</h3>
          <p style={{ fontSize: '13px', marginTop: '4px' }}>
            We don't have custom scenarios pre-configured for "{selectedLanguage}" yet, but you can try the generic hotel reservation module below!
          </p>
          <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={() => startScenario(DEFAULT_SCENARIO)}>
            Start Guest Reception Scenario
          </button>
        </div>
      ) : (
        <div className="roleplays-grid">
          {scenarios.map((scen) => (
            <div 
              key={scen.id} 
              className="glass-panel scenario-card glow-card"
              onClick={() => startScenario(scen)}
            >
              <div>
                <span className="stat-badge" style={{ marginBottom: '12px', display: 'inline-block' }}>Interactive</span>
                <h3 style={{ fontSize: '18px', color: 'white', marginBottom: '8px' }}>{scen.title}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>
                  {scen.description}
                </p>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Actor: {scen.character_name}
                </span>
                <span className="btn btn-outline-primary" style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '12px' }}>
                  Practice
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MAF Inspector Modal */}
      <MAFInspectorModal 
        mafData={activeMafModalData}
        isOpen={Boolean(activeMafModalData)}
        onClose={() => setActiveMafModalData(null)}
      />
    </div>
  );
}
