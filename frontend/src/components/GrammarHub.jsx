import React, { useState } from 'react';
import { Check, X, ArrowRight, RefreshCw, Award, AlertTriangle } from 'lucide-react';

const TOPICS_BY_LEVEL = {
  Beginner: ['Present Tense Conjugation', 'Subject Pronouns', 'Common Prepositions', 'Definite & Indefinite Articles', 'Simple Adjectives', 'Asking Questions'],
  Intermediate: ['Past Tense / Perfect Tense', 'Future Tense', 'Reflexive Verbs', 'Conditional Statements', 'Direct & Indirect Objects', 'Comparatives & Superlatives'],
  Advanced: ['Subjunctive Mood', 'Passive Voice', 'Compound Tenses', 'Relative Pronouns', 'Idiomatic Grammar structures', 'Complex Conjunctions']
};

export default function GrammarHub({ 
  selectedLanguage, 
  level, 
  incrementStat 
}) {
  const currentTopics = TOPICS_BY_LEVEL[level] || TOPICS_BY_LEVEL.Beginner;
  const [topic, setTopic] = useState(currentTopics[0]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Lesson data
  const [lessonTitle, setLessonTitle] = useState('');
  const [explanation, setExplanation] = useState('');
  const [examples, setExamples] = useState([]);
  const [quiz, setQuiz] = useState([]);
  
  // Lesson view vs Quiz view
  const [viewState, setViewState] = useState('select'); // select, lesson, quiz, result
  const [quizIndex, setQuizIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [textAnswer, setTextAnswer] = useState('');
  const [graded, setGraded] = useState(false);
  const [score, setScore] = useState(0);

  const loadGrammarLesson = async () => {
    setLoading(true);
    setViewState('select');
    setErrorMsg('');
    
    try {
      const response = await fetch('/api/grammar', {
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
        setLessonTitle(data.lesson_title);
        setExplanation(data.explanation);
        setExamples(data.examples || []);
        setQuiz(data.quiz || []);
        
        // Reset quiz variables
        setQuizIndex(0);
        setUserAnswers({});
        setTextAnswer('');
        setGraded(false);
        setScore(0);
        
        setViewState('lesson');
      } else {
        const err = await response.json().catch(() => ({}));
        setErrorMsg(err.detail || 'Failed to generate grammar lesson.');
      }
    } catch (e) {
      console.error("Failed to generate grammar lesson", e);
      setErrorMsg('Could not reach the backend server. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = () => {
    if (graded) return;
    
    const currentQuestion = quiz[quizIndex];
    let isCorrect = false;

    if (currentQuestion.type === 'multiple-choice') {
      const selected = userAnswers[quizIndex];
      isCorrect = selected === currentQuestion.correct_answer;
    } else {
      // Clean spelling for check
      const input = textAnswer.trim().toLowerCase();
      const answer = currentQuestion.correct_answer.trim().toLowerCase();
      isCorrect = input === answer;
      setUserAnswers(prev => ({ ...prev, [quizIndex]: textAnswer }));
    }

    if (isCorrect) {
      setScore(prev => prev + 1);
    }
    
    setGraded(true);
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 < quiz.length) {
      setQuizIndex(prev => prev + 1);
      setTextAnswer('');
      setGraded(false);
    } else {
      setViewState('result');
      incrementStat('quizzesCompleted');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>Grammar Hub</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
        Learn structural rules of {selectedLanguage} tailored to your proficiency level, read contextual explanations, and take practice quizzes.
      </p>

      {errorMsg && (
        <div className="api-warning-banner" style={{ marginBottom: '24px' }}>
          <AlertTriangle className="text-accent-error" style={{ width: '24px', height: '24px', flexShrink: 0 }} />
          <div>
            <h4 style={{ color: '#FFA5B5', fontWeight: 600, marginBottom: '2px' }}>Unable to Generate Grammar Lesson</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Select Topic Form */}
      {viewState === 'select' && !loading && (
        <div className="glass-panel" style={{ padding: '30px' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '20px' }}>Choose a Grammar Concept</h3>
          
          <div className="form-group">
            <label className="form-label">Grammar Focus Topic</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px', marginBottom: '24px' }}>
              {currentTopics.map((t) => (
                <button
                  key={t}
                  className={`btn ${topic === t ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setTopic(t)}
                  style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '14px 16px' }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          
          <button 
            className="btn btn-primary" 
            style={{ width: '100%', height: '48px' }}
            onClick={loadGrammarLesson}
          >
            Start Grammar Lesson
          </button>
        </div>
      )}

      {loading && (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center' }}>
          <RefreshCw className="typing-dot" style={{ width: '40px', height: '40px', color: 'var(--primary)', margin: '0 auto 16px', animation: 'spin 2s linear infinite' }} />
          <h3>Compiling Grammar Lesson with AI...</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            Our AI tutor is writing explanations, crafting example sentences, and generating practice questions.
          </p>
        </div>
      )}

      {/* Lesson View */}
      {viewState === 'lesson' && (
        <div className="glass-panel" style={{ padding: '30px' }}>
          <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px', marginBottom: '20px' }}>
            <span className="stat-badge" style={{ marginBottom: '8px', display: 'inline-block' }}>{level} Lesson</span>
            <h2 style={{ fontSize: '24px', color: 'white' }}>{lessonTitle}</h2>
          </div>

          {/* Explanation Text */}
          <div style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--text-primary)', marginBottom: '30px', whiteSpace: 'pre-wrap' }}>
            {explanation}
          </div>

          {/* Examples Panel */}
          {examples.length > 0 && (
            <div style={{ marginBottom: '35px' }}>
              <h3 style={{ fontSize: '16px', color: 'white', marginBottom: '16px' }}>Examples:</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {examples.map((ex, idx) => (
                  <div key={idx} style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--secondary)', marginBottom: '4px' }}>{ex.target}</div>
                    <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '6px' }}>{ex.translation}</div>
                    {ex.annotation && <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>💡 {ex.annotation}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => setViewState('select')}>
              Back to Topics
            </button>
            <button className="btn btn-primary" onClick={() => setViewState('quiz')}>
              Take Practice Quiz
              <ArrowRight style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
        </div>
      )}

      {/* Quiz Question View */}
      {viewState === 'quiz' && quiz.length > 0 && (
        <div className="glass-panel" style={{ padding: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '18px' }}>Grammar Practice Test</h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Lesson: {lessonTitle}</span>
            </div>
            <span className="stat-badge">Question {quizIndex + 1} of {quiz.length}</span>
          </div>

          {/* Question Text */}
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
            <p style={{ fontSize: '16px', color: 'white', lineHeight: 1.5 }}>
              {quiz[quizIndex].question_text}
            </p>
          </div>

          {/* Inputs based on type */}
          {quiz[quizIndex].type === 'multiple-choice' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {quiz[quizIndex].options.map((opt, idx) => {
                let statusClass = "";
                let showIcon = null;

                if (graded) {
                  if (opt === quiz[quizIndex].correct_answer) {
                    statusClass = "correct";
                    showIcon = <Check style={{ width: '14px', height: '14px', color: 'var(--accent-success)' }} />;
                  } else if (opt === userAnswers[quizIndex]) {
                    statusClass = "incorrect";
                    showIcon = <X style={{ width: '14px', height: '14px', color: 'var(--accent-error)' }} />;
                  }
                }

                return (
                  <div
                    key={idx}
                    className={`quiz-option ${statusClass} ${userAnswers[quizIndex] === opt ? 'selected' : ''}`}
                    onClick={() => !graded && setUserAnswers(prev => ({ ...prev, [quizIndex]: opt }))}
                  >
                    <div className="checkbox-circle" style={{ width: '20px', height: '20px', border: '1px solid rgba(255,255,255,0.2)' }}>
                      {showIcon}
                    </div>
                    <span>{opt}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            // Fill in the blank input
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                className="text-input"
                placeholder="Type your answer here..."
                value={textAnswer}
                onChange={(e) => !graded && setTextAnswer(e.target.value)}
                disabled={graded}
              />
              
              {graded && (
                <div style={{ padding: '16px', borderRadius: '12px', background: textAnswer.trim().toLowerCase() === quiz[quizIndex].correct_answer.toLowerCase() ? 'var(--accent-success-bg)' : 'var(--accent-error-bg)', border: '1px solid', borderColor: textAnswer.trim().toLowerCase() === quiz[quizIndex].correct_answer.toLowerCase() ? 'var(--accent-success)' : 'var(--accent-error)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                    {textAnswer.trim().toLowerCase() === quiz[quizIndex].correct_answer.toLowerCase() ? (
                      <>
                        <Check style={{ width: '18px', height: '18px', color: 'var(--accent-success)' }} />
                        Correct!
                      </>
                    ) : (
                      <>
                        <X style={{ width: '18px', height: '18px', color: 'var(--accent-error)' }} />
                        Incorrect
                      </>
                    )}
                  </div>
                  <div style={{ marginTop: '4px', fontSize: '13.5px' }}>
                    Correct Answer: <strong style={{ color: '#34D399' }}>{quiz[quizIndex].correct_answer}</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Graded explanation and navigation */}
          {graded ? (
            <div style={{ marginTop: '24px', animation: 'fadeIn 0.3s' }}>
              {quiz[quizIndex].explanation && (
                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {quiz[quizIndex].explanation}
                </div>
              )}
              
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleNextQuestion}>
                {quizIndex + 1 === quiz.length ? 'Show Results' : 'Next Question'}
              </button>
            </div>
          ) : (
            // Submit Button
            <button 
              className="btn btn-primary" 
              style={{ width: '100%', marginTop: '24px' }}
              onClick={submitAnswer}
              disabled={quiz[quizIndex].type === 'multiple-choice' ? !userAnswers[quizIndex] : !textAnswer.trim()}
            >
              Check Answer
            </button>
          )}
        </div>
      )}

      {/* Result view */}
      {viewState === 'result' && (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(124,58,237,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#C084FC', margin: '0 auto 20px' }}>
            <Award style={{ width: '40px', height: '40px' }} />
          </div>
          
          <h2 style={{ fontSize: '24px', color: 'white', marginBottom: '8px' }}>Exercise Complete!</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Lesson: <strong>{lessonTitle}</strong>
          </p>
          
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '20px', maxWidth: '300px', margin: '0 auto 30px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>YOUR SCORE</span>
            <span style={{ fontSize: '32px', fontWeight: 800, color: 'var(--secondary)' }}>
              {score} / {quiz.length}
            </span>
            <span style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px' }}>
              {score === quiz.length ? '🌟 Perfect score! Flawless grammar!' : score >= 3 ? '👍 Good job! Keep practicing.' : '📖 Review the lesson materials again.'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="btn btn-secondary" onClick={() => setViewState('lesson')}>
              Review Lesson
            </button>
            <button className="btn btn-primary" onClick={() => setViewState('select')}>
              Try Another Topic
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
