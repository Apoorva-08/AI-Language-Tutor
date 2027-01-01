import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Volume2, 
  Globe, 
  Sparkles, 
  CheckCheck,
  Mic,
  MicOff,
  Lightbulb,
  Award,
  Target,
  GraduationCap,
  Compass,
  BookOpen
} from 'lucide-react';
import { 
  MAFPipelineBanner, 
  MAFInspectorButton, 
  MAFInspectorModal 
} from './MAFPipelineVisualizer';
import { LANG_LOCALE_MAP } from '../utils/languages';

// Real-world tutor personas tailored to each language culture
const TUTOR_PERSONAS = {
  Spanish: { name: "Prof. Mateo", title: "Native Dialogue & Pragmatics Coach", city: "Madrid, Spain", avatar: "👨‍🏫" },
  French: { name: "Mme. Sophie", title: "Phonetics & Classical Grammar Specialist", city: "Paris, France", avatar: "👩‍🏫" },
  Italian: { name: "Maestro Marco", title: "Conversational Fluency & Cultural Guide", city: "Rome, Italy", avatar: "👨‍🍳" },
  Portuguese: { name: "Prof. Thiago", title: "Contemporary Brazilian & European Coach", city: "Rio de Janeiro, Brazil", avatar: "🏄‍♂️" },
  German: { name: "Dr. Hans", title: "Morphosyntax & Structural Precision Mentor", city: "Munich, Germany", avatar: "👨‍💼" },
  Japanese: { name: "Kenji Sensei", title: "Keigo & Natural Conversational Flow", city: "Tokyo, Japan", avatar: "🍵" },
  Mandarin: { name: "Teacher Lin", title: "Tonal Nuance & Everyday Scaffolding", city: "Beijing, China", avatar: "🏮" },
  Korean: { name: "Ji-won Ssaem", title: "Honorifics & K-Culture Immersion", city: "Seoul, South Korea", avatar: "✨" },
  Russian: { name: "Prof. Svetlana", title: "Case System & Russian Literature", city: "St. Petersburg, Russia", avatar: "📚" },
  Arabic: { name: "Ustadh Tariq", title: "Modern Standard & Dialectal Nuances", city: "Cairo, Egypt", avatar: "📜" },
  Hindi: { name: "Ananya Ji", title: "Respectful Registers & Practical Hindi", city: "Delhi, India", avatar: "🪔" },
  Turkish: { name: "Hoca Emre", title: "Bazaar Etiquette & Conversational Turkish", city: "Istanbul, Turkey", avatar: "☕" },
  Dutch: { name: "Docent Lars", title: "Direct Dutch & Gezelligheid Coach", city: "Amsterdam, Netherlands", avatar: "🚲" },
  Vietnamese: { name: "Cô Linh", title: "Tone Training & Kinship Pronouns", city: "Hanoi, Vietnam", avatar: "🌸" },
  English: { name: "Prof. James", title: "Idiomatic & Business English Coach", city: "London / New York", avatar: "🎓" }
};

export default function AITutorChat({ 
  selectedLanguage, 
  level, 
  chatHistory, 
  setChatHistory, 
  incrementStat 
}) {
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [playingMsgIndex, setPlayingMsgIndex] = useState(null);
  const [speechRate, setSpeechRate] = useState(1.0); // 1.0 = normal, 0.75 = slow for learning
  const [showTranslations, setShowTranslations] = useState({});
  const [activeMafModalData, setActiveMafModalData] = useState(null);
  const [lastPipelineLatency, setLastPipelineLatency] = useState(undefined);
  
  // Real Tutor Tutoring Focus Modes
  const [tutoringMode, setTutoringMode] = useState('balanced'); // balanced | strict_grammar | pronunciation | immersion
  
  // Voice Speech Recognition (Speech-to-Text)
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  const tutorInfo = TUTOR_PERSONAS[selectedLanguage] || {
    name: `${selectedLanguage} Tutor`,
    title: "Personal Language & Cultural Coach",
    city: "Native Speaker",
    avatar: "🧑‍🏫"
  };

  const langMapping = LANG_LOCALE_MAP;

  // Auto-scroll chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, loading]);

  // Voice Speech Synthesis (Tutor Speaking) with slow/normal rate toggle
  const handleSpeak = (text, index) => {
    if ('speechSynthesis' in window) {
      if (playingMsgIndex === index) {
        window.speechSynthesis.cancel();
        setPlayingMsgIndex(null);
        return;
      }
      
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langMapping[selectedLanguage] || 'en-US';
      utterance.rate = speechRate;
      utterance.onend = () => setPlayingMsgIndex(null);
      
      setPlayingMsgIndex(index);
      window.speechSynthesis.speak(utterance);
    } else {
      alert("Text-to-speech is not supported in this browser.");
    }
  };

  // Toggle Voice Input (Speech-to-Text Microphone)
  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = langMapping[selectedLanguage] || 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('');
        setInputMessage(transcript);
      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.error("Speech recognition startup error:", err);
      setIsListening(false);
    }
  };

  // Toggle single message translation
  const toggleTranslation = (index) => {
    setShowTranslations(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // Call API Chat Tutor powered by MAF with pedagogical tutoring mode
  const sendMessage = async (textToSend) => {
    if (!textToSend.trim() || loading) return;
    
    const userMsg = { role: 'user', content: textToSend };
    const updatedHistory = [...chatHistory, userMsg];
    setChatHistory(updatedHistory);
    setInputMessage('');
    setLoading(true);
    incrementStat('messagesSent');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_language: selectedLanguage,
          proficiency_level: level,
          history: chatHistory,
          message: textToSend,
          tutoring_mode: tutoringMode
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to get response');
      }

      const data = await response.json();
      
      if (data.maf && data.maf.total_latency_ms) {
        setLastPipelineLatency(data.maf.total_latency_ms);
      }

      setChatHistory(prev => [...prev, {
        role: 'model',
        content: JSON.stringify(data)
      }]);
      
      if (data.vocabulary && data.vocabulary.length > 0) {
        incrementStat('vocabLearned', data.vocabulary.length);
      }
      
    } catch (error) {
      console.error("Chat error:", error);
      setChatHistory(prev => [...prev, {
        role: 'model',
        content: JSON.stringify({
          tutor_message: `Notice: ${error.message}`,
          translation: "Could not fetch AI response.",
          suggestions: ["Retry", "¿Cómo estás?", "Hola"]
        })
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  // Render previous assistant responses properly
  const renderMessageContent = (msg, index) => {
    if (msg.role === 'user') {
      return <div className="message-bubble user-bubble">{msg.content}</div>;
    }
    
    let parsedData = {};
    try {
      parsedData = JSON.parse(msg.content);
    } catch {
      return <div className="message-bubble">{msg.content}</div>;
    }

    const { 
      tutor_message, 
      translation, 
      tutor_praise,
      tutor_challenge,
      corrections, 
      vocabulary, 
      maf 
    } = parsedData;

    const isTranslating = showTranslations[index];

    return (
      <div className="message-bubble model-bubble">
        {/* Tutor main native speech */}
        <div className="tutor-text">{tutor_message}</div>
        
        {/* Translation toggled */}
        {isTranslating && translation && (
          <div className="message-translation">
            {translation}
          </div>
        )}

        {/* Real Tutor Praise (Positive Reinforcement) */}
        {(tutor_praise || maf?.tutor_praise) && (
          <div className="tutor-praise-card">
            <div className="tutor-card-badge praise">
              <Award style={{ width: '13px', height: '13px', color: '#34d399' }} />
              <span>Tutor's Praise</span>
            </div>
            <p className="tutor-card-text">{tutor_praise || maf?.tutor_praise}</p>
          </div>
        )}

        {/* Dynamic Grammar Critic Corrections overlay with Memory Tricks */}
        {corrections && corrections.length > 0 && (
          <div className="corrections-container">
            <div className="corrections-header">
              <CheckCheck style={{ width: '14px', height: '14px', color: '#10b981' }} />
              <span>Grammar Critic & Syntax Audit</span>
              {maf?.linguistic_accuracy && (
                <span className="maf-accuracy-badge">{maf.linguistic_accuracy}% Accuracy</span>
              )}
            </div>
            <div className="corrections-body">
              {corrections.map((corr, cIdx) => (
                <div key={cIdx} className="correction-item">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                    <div>
                      <span className="correction-original">{corr.original}</span>
                      {" → "}
                      <span className="correction-corrected">{corr.corrected}</span>
                    </div>
                    {corr.rule_category && (
                      <span className="correction-category-badge">{corr.rule_category}</span>
                    )}
                  </div>
                  {corr.explanation && (
                    <div className="correction-explanation">
                      {corr.explanation}
                    </div>
                  )}
                  {corr.memory_trick && (
                    <div className="correction-memory-trick">
                      <Lightbulb style={{ width: '12px', height: '12px', color: '#facc15' }} />
                      <span><strong>Memory Trick:</strong> {corr.memory_trick}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Real Tutor Next Challenge */}
        {(tutor_challenge || maf?.tutor_challenge) && (
          <div className="tutor-challenge-card">
            <div className="tutor-card-badge challenge">
              <Target style={{ width: '13px', height: '13px', color: '#38bdf8' }} />
              <span>Tutor's Challenge For You</span>
            </div>
            <p className="tutor-card-text">{tutor_challenge || maf?.tutor_challenge}</p>
          </div>
        )}

        {/* MAF Cultural Guide Insight */}
        {maf && (maf.cultural_tip || maf.native_idiom?.phrase) && (
          <div className="maf-culture-card">
            <div className="maf-culture-header">
              <Compass style={{ width: '13px', height: '13px', color: '#a855f7' }} />
              <span>Cultural Pragmatics & Etiquette</span>
              {maf.cultural_register && (
                <span className="maf-register-pill">{maf.cultural_register}</span>
              )}
            </div>
            {maf.cultural_tip && (
              <p className="maf-culture-tip">{maf.cultural_tip}</p>
            )}
            {maf.native_idiom?.phrase && (
              <div className="maf-idiom-chip">
                <Sparkles style={{ width: '11px', height: '11px', color: '#fbbf24' }} />
                <span className="maf-idiom-term">"{maf.native_idiom.phrase}"</span>
                <span className="maf-idiom-meaning">({maf.native_idiom.meaning})</span>
              </div>
            )}
          </div>
        )}

        {/* Vocabulary Helpers */}
        {vocabulary && vocabulary.length > 0 && (
          <div className="vocab-panel">
            <div className="vocab-title">
              <BookOpen style={{ width: '13px', height: '13px', color: '#f59e0b' }} />
              Target Vocabulary
              {maf?.cefr_level && (
                <span className="maf-cefr-pill">CEFR {maf.cefr_level}</span>
              )}
            </div>
            {vocabulary.map((vocab, vIdx) => (
              <div key={vIdx} className="vocab-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="vocab-word">{vocab.word}</span>
                  {vocab.pronunciation && (
                    <span className="vocab-pronunciation">[{vocab.pronunciation}]</span>
                  )}
                  {vocab.cefr_level && (
                    <span className="vocab-cefr-tag">{vocab.cefr_level}</span>
                  )}
                </div>
                <span className="vocab-meaning">{vocab.meaning}</span>
              </div>
            ))}
          </div>
        )}

        {/* Message Action Utilities */}
        <div className="message-actions">
          <button 
            type="button"
            className={`btn btn-secondary btn-icon-only ${playingMsgIndex === index ? 'tts-playing' : ''}`}
            style={{ width: '32px', height: '32px', borderRadius: '8px' }}
            onClick={() => handleSpeak(tutor_message, index)}
            title={`Listen Pronunciation (${speechRate}x speed)`}
          >
            <Volume2 style={{ width: '15px', height: '15px' }} />
          </button>
          
          <button 
            type="button"
            className="btn btn-secondary btn-icon-only"
            style={{ width: '32px', height: '32px', borderRadius: '8px', fontSize: '11px', fontWeight: 600 }}
            onClick={() => setSpeechRate(prev => prev === 1.0 ? 0.75 : 1.0)}
            title="Toggle normal speed vs slow learning speed (0.75x)"
          >
            {speechRate === 1.0 ? '1x' : '0.7x'}
          </button>

          <button 
            type="button"
            className="btn btn-secondary btn-icon-only"
            style={{ width: '32px', height: '32px', borderRadius: '8px' }}
            onClick={() => toggleTranslation(index)}
            title="Toggle Translation"
          >
            <Globe style={{ width: '15px', height: '15px' }} />
          </button>

          {/* Open Multi-Agent Execution Details */}
          {maf && (
            <MAFInspectorButton 
              mafData={maf} 
              onClick={() => setActiveMafModalData(maf)} 
            />
          )}
        </div>
      </div>
    );
  };

  // Get Suggestions of the very last model response
  const getLastSuggestions = () => {
    if (chatHistory.length === 0) return [
      `¡Hola ${tutorInfo.name}! ¿Cómo estás?`,
      "Quiero aprender vocabulario para pedir comida.",
      "How do I introduce myself naturally?"
    ];
    const lastMsg = chatHistory[chatHistory.length - 1];
    if (lastMsg.role === 'user') return [];
    
    try {
      const data = JSON.parse(lastMsg.content);
      return data.suggestions || [];
    } catch {
      return [];
    }
  };

  const currentSuggestions = getLastSuggestions();

  return (
    <div className="glass-panel chat-window">
      {/* Top MAF Pipeline Status Bar */}
      <MAFPipelineBanner 
        totalLatency={lastPipelineLatency}
        agentCount={4}
        onOpenInfo={() => {
          const lastModelMsg = [...chatHistory].reverse().find(m => m.role === 'model');
          if (lastModelMsg) {
            try {
              const parsed = JSON.parse(lastModelMsg.content);
              if (parsed.maf) {
                setActiveMafModalData(parsed.maf);
                return;
              }
            } catch {
              // Fall back to default preview metadata below
            }
          }
          setActiveMafModalData({
            version: "1.0-MAF",
            total_latency_ms: 120,
            linguistic_accuracy: 96,
            cultural_register: "Polite / Social",
            cefr_level: level,
            agents_executed: [
              {
                agent_id: "partner_agent",
                agent_name: "Conversational Partner",
                role: "Native Speaker & Dialogue Lead",
                latency_ms: 45,
                status: "completed",
                thought_process: `Active personal tutor session in ${selectedLanguage} calibrated to ${level} CEFR criteria. Mode: ${tutoringMode}.`,
                output: { focus: "Pedagogical feedback, encouragement, and dialogue flow" }
              },
              {
                agent_id: "grammar_critic_agent",
                agent_name: "Grammar Critic",
                role: "Linguistic & Syntax Auditor",
                latency_ms: 38,
                status: "completed",
                thought_process: "Auditing syntax, subject-verb agreement, and generating memory mnemonics.",
                output: { syntax_status: "Nominal", error_count: 0 }
              },
              {
                agent_id: "culture_agent",
                agent_name: "Cultural & Pragmatics Guide",
                role: "Etiquette & Sociolinguistic Specialist",
                latency_ms: 40,
                status: "completed",
                thought_process: "Evaluating politeness register, honorifics, and everyday customs.",
                output: { register: "Warm & Courteous" }
              },
              {
                agent_id: "vocab_coach_agent",
                agent_name: "Vocabulary & Lexicon Coach",
                role: "Lexical Progression & Scaffolder",
                latency_ms: 35,
                status: "completed",
                thought_process: "Curating high-retention vocabulary, IPA pronunciation, and 3 contextual replies.",
                output: { cefr: level, new_terms_provided: 3 }
              }
            ]
          });
        }}
      />

      {/* Tutor Profile Header & Tutoring Mode Controls */}
      <div className="tutor-profile-header">
        <div className="tutor-identity">
          <div className="tutor-avatar-badge">{tutorInfo.avatar}</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 className="tutor-name">{tutorInfo.name}</h3>
              <span className="tutor-online-status">
                <span className="online-indicator" />
                Live Tutor
              </span>
            </div>
            <p className="tutor-title">{tutorInfo.title} • {tutorInfo.city}</p>
          </div>
        </div>

        {/* Tutoring Focus Mode Selector */}
        <div className="tutoring-mode-selector">
          <span className="tutoring-mode-label">
            <GraduationCap style={{ width: '13px', height: '13px' }} />
            Focus:
          </span>
          {[
            { id: 'balanced', label: '🎓 Balanced', title: 'Natural dialogue + gentle coaching' },
            { id: 'strict_grammar', label: '🔍 Strict Grammar', title: 'Deep dive into mistakes & rules' },
            { id: 'pronunciation', label: '🎙️ Phonics', title: 'Phonetic emphasis & speaking tips' },
            { id: 'immersion', label: '☕ Immersion', title: 'Fast-paced native conversational flow' }
          ].map(m => (
            <button
              key={m.id}
              type="button"
              className={`mode-pill ${tutoringMode === m.id ? 'active' : ''}`}
              onClick={() => setTutoringMode(m.id)}
              title={m.title}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chat-messages">
        {chatHistory.length === 0 && (
          <div style={{ textAlign: 'center', margin: 'auto', maxWidth: '460px', color: 'var(--text-secondary)' }}>
            <div className="maf-welcome-badge">
              <span style={{ fontSize: '32px' }}>{tutorInfo.avatar}</span>
            </div>
            <h4 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px' }}>
              Meet your personal {selectedLanguage} tutor, {tutorInfo.name}
            </h4>
            <p style={{ fontSize: '13px', lineHeight: 1.6, marginBottom: '14px' }}>
              Ask questions in English or converse directly in {selectedLanguage}. You can type or click the microphone 🎙️ to talk aloud. {tutorInfo.name} and the MAF team will guide your grammar, pronunciation, and cultural confidence.
            </p>
          </div>
        )}

        {chatHistory.map((msg, index) => (
          <div key={index} className={`message-wrapper ${msg.role === 'user' ? 'user' : 'model'}`}>
            <span className="message-sender">
              {msg.role === 'user' ? 'You' : `${tutorInfo.name} (${selectedLanguage})`}
            </span>
            {renderMessageContent(msg, index)}
          </div>
        ))}

        {loading && (
          <div className="message-wrapper model">
            <span className="message-sender">{tutorInfo.name}</span>
            <div className="message-bubble model-bubble" style={{ width: 'fit-content' }}>
              <div className="maf-typing-indicator">
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
                <span className="maf-typing-text">{tutorInfo.name} is reviewing your speech...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested replies chips */}
      {!loading && currentSuggestions.length > 0 && (
        <div className="suggestions-container">
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', width: '100%', gap: '4px', marginBottom: '4px' }}>
            <Sparkles style={{ width: '12px', height: '12px', color: 'var(--secondary)' }} />
            Suggested Replies (Click to Send):
          </span>
          {currentSuggestions.map((sug, idx) => (
            <button 
              key={idx} 
              type="button"
              className="suggestion-chip"
              onClick={() => sendMessage(sug)}
            >
              {sug}
            </button>
          ))}
        </div>
      )}

      {/* Input Submit form with Microphone Voice Input */}
      <form onSubmit={handleFormSubmit} className="chat-input-area">
        {/* Voice Input Mic Button */}
        <button
          type="button"
          className={`btn btn-secondary btn-icon-only ${isListening ? 'mic-active' : ''}`}
          onClick={toggleVoiceInput}
          title={isListening ? "Listening... click to stop" : "Speak into microphone"}
          style={{ width: '42px', height: '42px', borderRadius: '10px' }}
        >
          {isListening ? (
            <MicOff style={{ width: '18px', height: '18px', color: '#ef4444' }} />
          ) : (
            <Mic style={{ width: '18px', height: '18px', color: '#38bdf8' }} />
          )}
        </button>

        <input
          type="text"
          className="text-input"
          placeholder={isListening ? `Listening... speak in ${selectedLanguage} or English...` : `Chat in ${selectedLanguage} or ask ${tutorInfo.name} a question (e.g. "How do I say...")...`}
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          disabled={loading}
          style={{ flexGrow: 1 }}
        />
        
        <button 
          type="submit" 
          className="btn btn-primary btn-icon-only"
          disabled={loading || !inputMessage.trim()}
          title="Send to Tutor"
          style={{ width: '42px', height: '42px', borderRadius: '10px' }}
        >
          <Send style={{ width: '18px', height: '18px' }} />
        </button>
      </form>

      {/* MAF Inspector Modal */}
      <MAFInspectorModal 
        mafData={activeMafModalData}
        isOpen={Boolean(activeMafModalData)}
        onClose={() => setActiveMafModalData(null)}
      />
    </div>
  );
}
