import React, { useState } from 'react';
import { 
  Bot, 
  CheckCheck, 
  Compass, 
  BookOpen, 
  MessageSquare, 
  Sparkles, 
  Clock, 
  Layers, 
  X, 
  ShieldCheck, 
  Lightbulb, 
  Cpu
} from 'lucide-react';

const AGENT_THEMES = {
  partner_agent: {
    name: 'Conversational Partner',
    icon: MessageSquare,
    badgeClass: 'maf-badge-cyan',
    accentColor: '#00d2ff',
    borderClass: 'border-cyan'
  },
  grammar_critic_agent: {
    name: 'Grammar Critic',
    icon: CheckCheck,
    badgeClass: 'maf-badge-emerald',
    accentColor: '#10b981',
    borderClass: 'border-emerald'
  },
  culture_agent: {
    name: 'Cultural & Pragmatics Guide',
    icon: Compass,
    badgeClass: 'maf-badge-violet',
    accentColor: '#a855f7',
    borderClass: 'border-violet'
  },
  vocab_coach_agent: {
    name: 'Vocabulary & Lexicon Coach',
    icon: BookOpen,
    badgeClass: 'maf-badge-amber',
    accentColor: '#f59e0b',
    borderClass: 'border-amber'
  }
};

/**
 * Top Status Bar indicating MAF is running
 */
export function MAFPipelineBanner({ totalLatency, agentCount = 4, onOpenInfo }) {
  return (
    <div className="maf-status-banner">
      <div className="maf-status-left">
        <div className="maf-pulse-dot" />
        <div className="maf-status-title">
          <Cpu style={{ width: '15px', height: '15px', color: 'var(--accent-primary)' }} />
          <span>MAF Multi-Agent Pipeline Active</span>
        </div>
        <span className="maf-badge-count">{agentCount} Specialized Agents</span>
      </div>

      <div className="maf-status-right">
        {totalLatency !== undefined && (
          <span className="maf-latency-tag">
            <Clock style={{ width: '12px', height: '12px' }} />
            {totalLatency}ms pipeline
          </span>
        )}
        {onOpenInfo && (
          <button 
            type="button" 
            className="maf-info-btn"
            onClick={onOpenInfo}
            title="View Multi-Agent Architecture"
          >
            <Layers style={{ width: '13px', height: '13px' }} />
            <span>MAF Architecture</span>
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Trigger pill rendered inside each assistant chat bubble
 */
export function MAFInspectorButton({ mafData, onClick }) {
  if (!mafData) return null;
  const agents = mafData.agents_executed || [];

  return (
    <button 
      type="button" 
      className="maf-inspector-trigger"
      onClick={onClick}
      title="Open Multi-Agent Execution Inspector"
    >
      <div className="maf-trigger-glow" />
      <Sparkles style={{ width: '13px', height: '13px', color: '#38bdf8' }} />
      <span>Inspect MAF Agents</span>
      <span className="maf-trigger-count">({agents.length})</span>
      {mafData.total_latency_ms ? (
        <span className="maf-trigger-ms">{mafData.total_latency_ms}ms</span>
      ) : null}
    </button>
  );
}

/**
 * Full Modal / Drawer displaying individual agent execution traces
 */
export function MAFInspectorModal({ mafData, isOpen, onClose }) {
  const [selectedAgentIndex, setSelectedAgentIndex] = useState(0);

  if (!isOpen || !mafData) return null;

  const agents = mafData.agents_executed || [];
  const selectedAgent = agents[selectedAgentIndex] || agents[0];
  const theme = selectedAgent ? (AGENT_THEMES[selectedAgent.agent_id] || AGENT_THEMES.partner_agent) : null;
  const AgentIcon = theme ? theme.icon : Bot;

  return (
    <div className="maf-modal-overlay" onClick={onClose}>
      <div className="maf-modal-container glass-panel" onClick={e => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="maf-modal-header">
          <div className="maf-modal-title-group">
            <div className="maf-modal-icon-badge">
              <Cpu style={{ width: '20px', height: '20px', color: '#38bdf8' }} />
            </div>
            <div>
              <h3 className="maf-modal-title">Multi-Agent Framework (MAF) Inspector</h3>
              <p className="maf-modal-subtitle">
                Decomposed agent execution traces, reasoning steps, and linguistic telemetry.
              </p>
            </div>
          </div>
          <button type="button" className="maf-close-btn" onClick={onClose}>
            <X style={{ width: '18px', height: '18px' }} />
          </button>
        </div>

        {/* Overview Stat Bar */}
        <div className="maf-stat-bar">
          <div className="maf-stat-card">
            <span className="maf-stat-label">Total Latency</span>
            <span className="maf-stat-val text-cyan">{mafData.total_latency_ms || 0} ms</span>
          </div>
          <div className="maf-stat-card">
            <span className="maf-stat-label">Linguistic Accuracy</span>
            <span className="maf-stat-val text-emerald">{mafData.linguistic_accuracy || 95}%</span>
          </div>
          <div className="maf-stat-card">
            <span className="maf-stat-label">Social Register</span>
            <span className="maf-stat-val text-violet">{mafData.cultural_register || 'Neutral'}</span>
          </div>
          <div className="maf-stat-card">
            <span className="maf-stat-label">CEFR Progression</span>
            <span className="maf-stat-val text-amber">{mafData.cefr_level || 'A1'}</span>
          </div>
        </div>

        {/* Modal Body: Agent Tabs + Content */}
        <div className="maf-modal-body">
          {/* Left Agent Selector Column */}
          <div className="maf-agents-nav">
            <span className="maf-nav-heading">PIPELINE AGENTS ({agents.length})</span>
            {agents.map((agent, idx) => {
              const itemTheme = AGENT_THEMES[agent.agent_id] || AGENT_THEMES.partner_agent;
              const IconComp = itemTheme.icon;
              const isSelected = selectedAgentIndex === idx;

              return (
                <button
                  key={agent.agent_id || idx}
                  type="button"
                  className={`maf-agent-tab ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedAgentIndex(idx)}
                >
                  <div className={`maf-agent-tab-icon ${itemTheme.badgeClass}`}>
                    <IconComp style={{ width: '16px', height: '16px' }} />
                  </div>
                  <div className="maf-agent-tab-info">
                    <span className="maf-agent-tab-name">{agent.agent_name}</span>
                    <span className="maf-agent-tab-role">{agent.role}</span>
                  </div>
                  <span className="maf-tab-latency">{agent.latency_ms}ms</span>
                </button>
              );
            })}
          </div>

          {/* Right Agent Trace Detail Panel */}
          {selectedAgent && (
            <div className="maf-agent-detail-panel">
              <div className="maf-detail-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className={`maf-detail-icon ${theme.badgeClass}`}>
                    <AgentIcon style={{ width: '20px', height: '20px' }} />
                  </div>
                  <div>
                    <h4 className="maf-detail-title">{selectedAgent.agent_name}</h4>
                    <span className="maf-detail-role">{selectedAgent.role}</span>
                  </div>
                </div>
                <div className="maf-detail-meta">
                  <span className="maf-status-pill success">
                    <ShieldCheck style={{ width: '13px', height: '13px' }} />
                    {selectedAgent.status}
                  </span>
                  <span className="maf-latency-pill">
                    <Clock style={{ width: '13px', height: '13px' }} />
                    {selectedAgent.latency_ms}ms
                  </span>
                </div>
              </div>

              {/* Agent Thought / Reasoning Block */}
              <div className="maf-thought-box">
                <div className="maf-thought-heading">
                  <Lightbulb style={{ width: '14px', height: '14px', color: '#facc15' }} />
                  <span>Agent Thought Stream & Reasoning</span>
                </div>
                <p className="maf-thought-content">{selectedAgent.thought_process}</p>
              </div>

              {/* Agent Structured Output Inspector */}
              <div className="maf-output-box">
                <span className="maf-output-heading">Agent Structured Contribution:</span>
                <pre className="maf-json-code">
                  {JSON.stringify(selectedAgent.output, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Showcase component for the Dashboard explaining MAF
 */
export function MAFArchitectureCard() {
  const [activeInfoAgent, setActiveInfoAgent] = useState('partner_agent');

  const agentsList = [
    {
      id: 'partner_agent',
      name: 'Conversational Partner',
      role: 'Native Speaker & Dialogue Lead',
      description: 'Drives engaging, natural dialogues calibrated to the learner’s CEFR level with tone-aware translation.',
      icon: MessageSquare,
      theme: 'cyan'
    },
    {
      id: 'grammar_critic_agent',
      name: 'Grammar Critic',
      role: 'Linguistic & Syntax Auditor',
      description: 'Performs precision morphosyntactic parsing, detects tense/gender agreement issues, and computes accuracy.',
      icon: CheckCheck,
      theme: 'emerald'
    },
    {
      id: 'culture_agent',
      name: 'Cultural & Pragmatics Guide',
      role: 'Etiquette & Sociolinguistic Specialist',
      description: 'Evaluates social register (formal/informal), politeness nuances, regional idioms, and daily customs.',
      icon: Compass,
      theme: 'violet'
    },
    {
      id: 'vocab_coach_agent',
      name: 'Vocabulary & Lexicon Coach',
      role: 'Lexical Progression & Scaffolder',
      description: 'Curates key vocabulary with IPA pronunciation, tags CEFR difficulty, and generates 3 contextual responses.',
      icon: BookOpen,
      theme: 'amber'
    }
  ];

  const selected = agentsList.find(a => a.id === activeInfoAgent) || agentsList[0];
  const IconComp = selected.icon;

  return (
    <div className="maf-architecture-card glass-panel">
      <div className="maf-arch-header">
        <div className="maf-arch-title-group">
          <div className="maf-arch-icon">
            <Cpu style={{ width: '22px', height: '22px', color: 'var(--accent-primary)' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Multi-Agent Framework (MAF) Engine</h3>
              <span className="maf-badge-verified">Core Architecture</span>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
              Instead of a single monolithic prompt, Polyglot coordinates 4 specialized agents working in parallel.
            </p>
          </div>
        </div>
      </div>

      <div className="maf-arch-grid">
        {agentsList.map(agent => {
          const ItemIcon = agent.icon;
          const isSelected = activeInfoAgent === agent.id;
          return (
            <div 
              key={agent.id}
              className={`maf-arch-agent-card ${isSelected ? 'active' : ''} border-${agent.theme}`}
              onClick={() => setActiveInfoAgent(agent.id)}
            >
              <div className={`maf-arch-agent-icon maf-badge-${agent.theme}`}>
                <ItemIcon style={{ width: '18px', height: '18px' }} />
              </div>
              <div className="maf-arch-agent-info">
                <span className="maf-arch-name">{agent.name}</span>
                <span className="maf-arch-role">{agent.role}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="maf-arch-detail glass-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div className={`maf-arch-agent-icon maf-badge-${selected.theme}`}>
            <IconComp style={{ width: '18px', height: '18px' }} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '15px', color: 'var(--text-primary)' }}>{selected.name}</h4>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{selected.role}</span>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {selected.description}
        </p>
      </div>
    </div>
  );
}
