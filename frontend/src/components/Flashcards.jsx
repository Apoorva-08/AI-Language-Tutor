import React, { useState } from 'react';
import { BookOpen, Volume2, ArrowLeft, ArrowRight, Eye, RefreshCw, HelpCircle, Check, X, AlertTriangle } from 'lucide-react';
import { LANG_LOCALE_MAP } from '../utils/languages';

const TOPICS_LIST = [
  'Greetings & Manners',
  'Travel & Directions',
  'Food & Dining',
  'Shopping & Money',
  'Everyday Items',
  'Work & Business',
  'Feelings & Health'
];

export default function Flashcards({ 
  selectedLanguage, 
  level, 
  incrementStat 
}) {
  const [topic, setTopic] = useState(TOPICS_LIST[0]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Quiz states
  const [quizMode, setQuizMode] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const loadFlashcards = async () => {
    setLoading(true);
    setQuizMode(false);
    setErrorMsg('');
    try {
      const response = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_language: selectedLanguage,
          proficiency_level: level,
          topic: topic
        })
      });

      if (response.ok) {
        const data = await response.json();
        setCards(data.flashcards || []);
        setCurrentIndex(0);
        setIsFlipped(false);
        incrementStat('vocabLearned', data.flashcards?.length || 0);
      } else {
        const err = await response.json().catch(() => ({}));
        setErrorMsg(err.detail || 'Failed to generate flashcards.');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Could not reach the backend server. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (e, text) => {
    e.stopPropagation(); // Don't flip the card when clicking speak
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = LANG_LOCALE_MAP[selectedLanguage] || 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % cards.length);
    }, 150);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    }, 150);
  };

  // Generate Vocabulary Multiple Choice Quiz client-side using loaded flashcards
  const startQuiz = () => {
    if (cards.length < 4) {
      alert("Need at least 4 flashcards to generate a multiple choice quiz!");
      return;
    }

    const questions = cards.map((card, idx) => {
      // Correct answer is the translation
      const correctAnswer = card.translation;
      
      // Select 3 random incorrect answers from other cards translations
      const otherTranslations = cards
        .filter((_, cIdx) => cIdx !== idx)
        .map(c => c.translation);
      
      // Shuffle other translations
      const distractors = otherTranslations.sort(() => 0.5 - Math.random()).slice(0, 3);
      
      // Pool and shuffle options
      const options = [correctAnswer, ...distractors].sort(() => 0.5 - Math.random());
      
      return {
        word: card.word,
        pronunciation: card.pronunciation,
        options: options,
        correct_answer: correctAnswer,
        example: card.example_sentence
      };
    });

    setQuizQuestions(questions.sort(() => 0.5 - Math.random()));
    setQuizIndex(0);
    setSelectedAnswer(null);
    setQuizScore(0);
    setQuizCompleted(false);
    setQuizMode(true);
  };

  const handleAnswerSelect = (option) => {
    if (selectedAnswer !== null) return; // Answered already
    setSelectedAnswer(option);
    if (option === quizQuestions[quizIndex].correct_answer) {
      setQuizScore(prev => prev + 1);
    }
  };

  const nextQuizQuestion = () => {
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex(prev => prev + 1);
      setSelectedAnswer(null);
    } else {
      setQuizCompleted(true);
      incrementStat('quizzesCompleted');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>Vocabulary Flashcards</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
        Generate context-aware vocabulary sheets dynamically, review them with 3D cards, and test your retention.
      </p>

      {/* Settings Selector */}
      {!quizMode && (
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', marginBottom: '30px' }}>
          <div style={{ flexGrow: 1, minWidth: '200px' }}>
            <label className="form-label">Select Category Topic</label>
            <select 
              className="select-input" 
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              {TOPICS_LIST.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          
          <button 
            className="btn btn-primary" 
            style={{ marginTop: '24px', height: '46px' }}
            onClick={loadFlashcards}
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Generate Deck'}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="api-warning-banner" style={{ marginBottom: '24px' }}>
          <AlertTriangle className="text-accent-error" style={{ width: '24px', height: '24px', flexShrink: 0 }} />
          <div>
            <h4 style={{ color: '#FFA5B5', fontWeight: 600, marginBottom: '2px' }}>Unable to Generate Flashcards</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{errorMsg}</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center' }}>
          <RefreshCw className="typing-dot" style={{ width: '40px', height: '40px', color: 'var(--primary)', margin: '0 auto 16px', animation: 'spin 2s linear infinite' }} />
          <h3>Generating Flashcards with AI...</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            The AI is generating vocabulary words, translations, examples, and phonetic spellings for "{topic}".
          </p>
        </div>
      )}

      {/* Render Flashcards Scene */}
      {!loading && cards.length > 0 && !quizMode && (
        <div className="flashcards-container">
          <div className={`flashcard-scene ${isFlipped ? 'is-flipped' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
            <div className="flashcard-inner">
              
              {/* Front side */}
              <div className="glass-panel flashcard-face flashcard-front">
                <span className="stat-badge" style={{ position: 'absolute', top: '20px', left: '20px' }}>
                  {topic}
                </span>
                
                <h2 style={{ fontSize: '36px', color: 'white', marginBottom: '8px' }}>
                  {cards[currentIndex].word}
                </h2>
                
                {cards[currentIndex].pronunciation && (
                  <p style={{ color: 'var(--secondary)', fontSize: '16px', fontStyle: 'italic', marginBottom: '20px' }}>
                    [{cards[currentIndex].pronunciation}]
                  </p>
                )}

                <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                  <button 
                    className="btn btn-secondary"
                    onClick={(e) => handleSpeak(e, cards[currentIndex].word)}
                  >
                    <Volume2 style={{ width: '16px', height: '16px' }} />
                    Pronounce
                  </button>
                  
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Eye style={{ width: '14px', height: '14px' }} />
                    Click card to flip
                  </span>
                </div>
              </div>

              {/* Back side */}
              <div className="glass-panel flashcard-face flashcard-back">
                <span className="stat-badge" style={{ position: 'absolute', top: '20px', left: '20px', background: 'var(--secondary-glow)', color: '#22D3EE' }}>
                  Translation
                </span>

                <h3 style={{ fontSize: '24px', color: 'white', marginBottom: '16px' }}>
                  {cards[currentIndex].translation}
                </h3>

                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', width: '100%', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <p style={{ fontSize: '15px', color: '#D8B4FE', fontWeight: 500, marginBottom: '6px' }}>
                    {cards[currentIndex].example_sentence}
                  </p>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {cards[currentIndex].example_translation}
                  </p>
                </div>

                <button 
                  className="btn btn-secondary"
                  style={{ marginTop: '24px' }}
                  onClick={(e) => handleSpeak(e, cards[currentIndex].example_sentence)}
                >
                  <Volume2 style={{ width: '16px', height: '16px' }} />
                  Speak Example
                </button>
              </div>

            </div>
          </div>

          {/* Navigation Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <button className="btn btn-secondary" onClick={handlePrev}>
              <ArrowLeft style={{ width: '16px', height: '16px' }} />
              Prev
            </button>
            
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Card {currentIndex + 1} of {cards.length}
            </span>
            
            <button className="btn btn-secondary" onClick={handleNext}>
              Next
              <ArrowRight style={{ width: '16px', height: '16px' }} />
            </button>
          </div>

          <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.08)', margin: '10px 0' }} />

          <button className="btn btn-primary" style={{ width: '100%', gap: '8px' }} onClick={startQuiz}>
            <HelpCircle style={{ width: '18px', height: '18px' }} />
            Test Yourself (Start Quiz)
          </button>
        </div>
      )}

      {/* Render Vocabulary Quiz */}
      {quizMode && quizQuestions.length > 0 && (
        <div className="glass-panel quiz-container" style={{ padding: '30px' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '18px' }}>Vocabulary Review Quiz</h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Topic: {topic}</span>
            </div>
            <span className="stat-badge">Question {quizIndex + 1} of {quizQuestions.length}</span>
          </div>

          {!quizCompleted ? (
            <div>
              <div style={{ background: 'rgba(124, 58, 237, 0.1)', border: '1px dashed var(--primary)', borderRadius: '16px', padding: '24px', textAlign: 'center', marginBottom: '24px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  What is the English translation of:
                </span>
                <h2 style={{ fontSize: '32px', color: 'white', margin: '8px 0' }}>
                  {quizQuestions[quizIndex].word}
                </h2>
                {quizQuestions[quizIndex].pronunciation && (
                  <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', fontSize: '13px' }}>
                    [{quizQuestions[quizIndex].pronunciation}]
                  </p>
                )}
              </div>

              {/* Multiple Choice Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {quizQuestions[quizIndex].options.map((option, idx) => {
                  let statusClass = "";
                  let showIcon = null;
                  
                  if (selectedAnswer !== null) {
                    if (option === quizQuestions[quizIndex].correct_answer) {
                      statusClass = "correct";
                      showIcon = <Check style={{ width: '16px', height: '16px', color: 'var(--accent-success)' }} />;
                    } else if (option === selectedAnswer) {
                      statusClass = "incorrect";
                      showIcon = <X style={{ width: '16px', height: '16px', color: 'var(--accent-error)' }} />;
                    }
                  }

                  return (
                    <div 
                      key={idx}
                      className={`quiz-option ${statusClass} ${selectedAnswer === option ? 'selected' : ''}`}
                      onClick={() => handleAnswerSelect(option)}
                    >
                      <div className="checkbox-circle" style={{ width: '22px', height: '22px', border: '1px solid rgba(255,255,255,0.2)' }}>
                        {showIcon}
                      </div>
                      <span style={{ fontSize: '15px' }}>{option}</span>
                    </div>
                  );
                })}
              </div>

              {/* Explanations and Next controls */}
              {selectedAnswer !== null && (
                <div style={{ marginTop: '24px', animation: 'fadeIn 0.3s ease-in-out' }}>
                  <div style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '20px' }}>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      Example Usage: <strong style={{ color: '#D8B4FE' }}>{quizQuestions[quizIndex].example}</strong>
                    </p>
                  </div>
                  
                  <button className="btn btn-primary" style={{ width: '100%' }} onClick={nextQuizQuestion}>
                    {quizIndex + 1 === quizQuestions.length ? 'Finish Quiz' : 'Next Question'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            // Quiz Results
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981', margin: '0 auto 20px' }}>
                <Check style={{ width: '40px', height: '40px' }} />
              </div>
              <h2 style={{ fontSize: '24px', color: 'white', marginBottom: '8px' }}>Quiz Completed!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                You scored <strong style={{ color: 'var(--secondary)' }}>{quizScore}</strong> out of <strong>{quizQuestions.length}</strong>.
              </p>
              
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button className="btn btn-secondary" onClick={() => setQuizMode(false)}>
                  Return to Cards
                </button>
                <button className="btn btn-primary" onClick={startQuiz}>
                  Retake Quiz
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {cards.length === 0 && !loading && (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <BookOpen style={{ width: '48px', height: '48px', color: 'var(--primary)', margin: '0 auto 16px' }} />
          <h3>No Cards Loaded</h3>
          <p style={{ fontSize: '13px', marginTop: '4px' }}>
            Select a topic category above and click <strong>Generate Deck</strong> to compile an AI-powered vocabulary sheet.
          </p>
        </div>
      )}
    </div>
  );
}
