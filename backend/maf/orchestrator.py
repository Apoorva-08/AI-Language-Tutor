import asyncio
import time
from typing import Dict, Any, List
from maf.agents.tutor_agent import PartnerAgent
from maf.agents.grammar_agent import GrammarCriticAgent
from maf.agents.culture_agent import CultureAgent
from maf.agents.vocab_agent import VocabCoachAgent

class MAFOrchestrator:
    """
    Multi-Agent Framework Orchestrator
    Coordinates execution of specialized language agents and aggregates their insights.
    """
    def __init__(self):
        self.partner_agent = PartnerAgent()
        self.grammar_agent = GrammarCriticAgent()
        self.culture_agent = CultureAgent()
        self.vocab_agent = VocabCoachAgent()
        self.agents = [
            self.partner_agent,
            self.grammar_agent,
            self.culture_agent,
            self.vocab_agent
        ]

    def get_agents_directory(self) -> List[Dict[str, Any]]:
        return [agent.get_metadata() for agent in self.agents]

    async def process_chat(self, context: Dict[str, Any]) -> Dict[str, Any]:
        overall_start = time.time()

        # Step 1: Run Partner, Grammar Critic, and Cultural Guide concurrently
        partner_task = self.partner_agent.execute(context)
        grammar_task = self.grammar_agent.execute(context)
        culture_task = self.culture_agent.execute(context)

        partner_res, grammar_res, culture_res = await asyncio.gather(
            partner_task, grammar_task, culture_task
        )

        # Step 2: Run Vocab Coach with the generated partner reply context
        vocab_context = {
            **context,
            "partner_reply": partner_res.output.get("reply", "")
        }
        vocab_res = await self.vocab_agent.execute(vocab_context)

        total_latency = int((time.time() - overall_start) * 1000)

        # Step 3: Response Synthesis
        # Standardize corrections format
        corrections = grammar_res.output.get("corrections", [])
        formatted_corrections = []
        for c in corrections:
            formatted_corrections.append({
                "original": c.get("original", ""),
                "corrected": c.get("corrected", ""),
                "explanation": c.get("explanation", ""),
                "memory_trick": c.get("memory_trick", ""),
                "rule_category": c.get("rule_category", "Grammar"),
                "severity": c.get("severity", "minor")
            })

        # Standardize vocabulary
        vocab_items = vocab_res.output.get("vocabulary", [])
        target_lang = context.get("target_language", "Spanish")
        suggestions = vocab_res.output.get("suggestions") or [
            f"How do I say that in {target_lang}?",
            "Can you give me an example sentence?",
            "Thank you for your help!"
        ]

        # Synthesized final payload
        response = {
            # Backward-compatible fields
            "tutor_message": partner_res.output.get("reply", ""),
            "translation": partner_res.output.get("translation", ""),
            "tutor_praise": partner_res.output.get("tutor_praise", "Great job practicing today!"),
            "tutor_challenge": partner_res.output.get("tutor_challenge", f"Try to reply in {context.get('target_language', 'Spanish')} with a full thought."),
            "corrections": formatted_corrections,
            "vocabulary": vocab_items,
            "suggestions": suggestions,

            # MAF Multi-Agent Framework Metadata
            "maf": {
                "version": "1.0-MAF",
                "orchestrator_status": "success",
                "total_latency_ms": total_latency,
                "agent_count": len(self.agents),
                "agents_executed": [
                    partner_res.model_dump(),
                    grammar_res.model_dump(),
                    culture_res.model_dump(),
                    vocab_res.model_dump()
                ],
                "tutoring_mode": context.get("tutoring_mode", "balanced"),
                "tutor_praise": partner_res.output.get("tutor_praise", "Great job practicing today!"),
                "tutor_challenge": partner_res.output.get("tutor_challenge", ""),
                "linguistic_accuracy": grammar_res.output.get("accuracy_score", 95),
                "grammar_tip": grammar_res.output.get("praise_or_tip", ""),
                "cultural_register": culture_res.output.get("register", "Neutral"),
                "cultural_tip": culture_res.output.get("cultural_tip", ""),
                "native_idiom": culture_res.output.get("native_idiom", {}),
                "cefr_level": vocab_res.output.get("cefr_assessment", context.get("proficiency_level", "Beginner"))
            }
        }

        return response

    async def process_roleplay(self, context: Dict[str, Any], scenario: Dict[str, Any]) -> Dict[str, Any]:
        """
        MAF execution within a scenario roleplay
        """
        overall_start = time.time()
        context_with_scenario = {**context, "scenario": scenario}

        # Step 1: Run Partner, Grammar, Culture
        partner_task = self.partner_agent.execute(context_with_scenario)
        grammar_task = self.grammar_agent.execute(context_with_scenario)
        culture_task = self.culture_agent.execute(context_with_scenario)

        partner_res, grammar_res, culture_res = await asyncio.gather(
            partner_task, grammar_task, culture_task
        )

        # Step 2: Run Vocab Coach
        vocab_context = {
            **context_with_scenario,
            "partner_reply": partner_res.output.get("reply", "")
        }
        vocab_res = await self.vocab_agent.execute(vocab_context)

        total_latency = int((time.time() - overall_start) * 1000)

        # Evaluate goals completion status
        goals = scenario.get("goals", [])
        history = context.get("history", [])
        llm_goals = partner_res.output.get("goals_completed")

        goals_status = []
        if isinstance(llm_goals, list) and len(llm_goals) == len(goals):
            for g, is_done in zip(goals, llm_goals):
                goals_status.append({
                    "goal_text": g,
                    "completed": bool(is_done)
                })
        else:
            # Offline fallback: count actual learner replies (ignore initial auto-starter turn when history is empty)
            user_turns = sum(1 for m in history if m.get("role") == "user")
            if len(history) > 0:
                user_turns += 1
            for idx, g in enumerate(goals):
                goals_status.append({
                    "goal_text": g,
                    "completed": user_turns > idx
                })

        all_completed = bool(goals_status) and all(item["completed"] for item in goals_status)

        response = {
            "character_message": partner_res.output.get("reply", ""),
            "translation": partner_res.output.get("translation", ""),
            "corrections": grammar_res.output.get("corrections", []),
            "vocabulary": vocab_res.output.get("vocabulary", []),
            "suggestions": vocab_res.output.get("suggestions", []),
            "goals_status": goals_status,
            "scenario_completed": all_completed,
            "maf": {
                "version": "1.0-MAF",
                "orchestrator_status": "success",
                "total_latency_ms": total_latency,
                "agents_executed": [
                    partner_res.model_dump(),
                    grammar_res.model_dump(),
                    culture_res.model_dump(),
                    vocab_res.model_dump()
                ],
                "linguistic_accuracy": grammar_res.output.get("accuracy_score", 90),
                "cultural_register": culture_res.output.get("register", "Neutral"),
                "cultural_tip": culture_res.output.get("cultural_tip", "")
            }
        }
        return response
