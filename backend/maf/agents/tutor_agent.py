import json
import os
from typing import Dict, Any, Tuple
from maf.base import BaseAgent
import google.generativeai as genai

class PartnerAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            agent_id="partner_agent",
            agent_name="Conversational Partner",
            role="Native Speaker & Dialogue Lead",
            description="Drives conversational flow in the target language calibrated to the learner's CEFR level.",
            icon="MessageSquare",
            color_theme="cyan"
        )

    async def run(self, context: Dict[str, Any]) -> Tuple[str, Dict[str, Any]]:
        target_language = context.get("target_language", "Spanish")
        level = context.get("proficiency_level", "Beginner")
        user_message = context.get("message", "")
        history = context.get("history", [])
        scenario = context.get("scenario") # Optional for roleplay mode
        mode = context.get("tutoring_mode", "balanced") # balanced | strict_grammar | pronunciation | immersion

        thought = f"Analyzing input from {level} learner in {target_language} (Mode: {mode}). Formulating pedagogical tutor dialogue with positive reinforcement and next conversational challenge."
        
        api_key = os.getenv("GEMINI_API_KEY")
        if api_key and not api_key.startswith("your_"):
            try:
                mode_instructions = {
                    "balanced": "Maintain a natural conversational rhythm with supportive coaching and a follow-up question.",
                    "strict_grammar": "Pay strict attention to grammatical precision and encourage clean syntactic structures.",
                    "pronunciation": "Include phonetic hints or stress guides for challenging words in your response.",
                    "immersion": "Speak purely like a native companion, using rich idiomatic phrasing and cultural expressions."
                }.get(mode, "Maintain a supportive, pedagogical conversational flow.")

                scenario_prompt = ""
                goals_schema = ""
                if scenario:
                    goals_list = scenario.get("goals", [])
                    goals_formatted = "\n".join(f"  {i + 1}. {g}" for i, g in enumerate(goals_list))
                    scenario_prompt = f"""
Scenario Roleplay Character: {scenario.get("character_name", "")}
Scenario Title: {scenario.get("title", "")}
Scenario Description: {scenario.get("description", "")}
Learner Conversation Goals to evaluate across the entire conversation so far:
{goals_formatted}
"""
                    goals_schema = ',\n  "goals_completed": [true/false for each numbered goal above in order, based ONLY on what the learner has actually accomplished so far in the conversation]'

                system_instruction = f"""
You are an expert, warm, and highly engaging personal language tutor.
Target Language: {target_language}
Learner's Current Level: {level}
Tutoring Focus Mode: {mode} ({mode_instructions})
{scenario_prompt}

Pedagogical Instructions:
1. Act just like a real personal language teacher: encouraging, patient, observant, and inspiring.
2. If the user asks a question in English (e.g. 'How do I say X?' or 'Explain grammar rule Y'), provide a clear pedagogical explanation in English first, show the correct expression in {target_language}, and prompt them to practice using it in a sentence.
3. If the user speaks in {target_language}, respond naturally in {target_language} matched to their {level} level, and always end your turn with an engaging question or conversational prompt to keep them talking.
4. Provide a 'tutor_praise': one specific sentence acknowledging what the learner did well (e.g., good vocabulary, attempting a difficult tense, polite greeting).
5. Provide a 'tutor_challenge': one concrete question or task for their next turn to practice their speaking skills.

Respond strictly in JSON:
{{
  "thought_summary": "1-sentence on pedagogical teaching strategy",
  "reply": "Your message to the learner in {target_language} (or bilingual explanation if asked in English)",
  "translation": "English translation of your reply",
  "tutor_praise": "Warm positive reinforcement of what they did right",
  "tutor_challenge": "Specific follow-up question or task for their next message",
  "tone": "encouraging | friendly | inquisitive | patient"{goals_schema}
}}
"""
                model = genai.GenerativeModel(
                    model_name=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
                    generation_config={"response_mime_type": "application/json"},
                    system_instruction=system_instruction
                )

                contents = []
                for msg in history[-6:]:
                    r = "user" if msg.get("role") == "user" else "model"
                    raw_content = msg.get("content", "")
                    if r == "model":
                        try:
                            parsed_hist = json.loads(raw_content)
                            raw_content = parsed_hist.get("tutor_message") or parsed_hist.get("character_message") or raw_content
                        except (ValueError, TypeError):
                            pass
                    contents.append({"role": r, "parts": [raw_content]})
                contents.append({"role": "user", "parts": [user_message]})

                res = await model.generate_content_async(contents)
                raw = res.text.strip()
                if raw.startswith("```json"):
                    raw = raw[7:]
                if raw.endswith("```"):
                    raw = raw[:-3]
                parsed = json.loads(raw.strip())
                agent_thought = parsed.get("thought_summary", thought)
                result_payload = {
                    "reply": parsed.get("reply", ""),
                    "translation": parsed.get("translation", ""),
                    "tutor_praise": parsed.get("tutor_praise", "Great effort expressing your thoughts clearly!"),
                    "tutor_challenge": parsed.get("tutor_challenge", f"Can you reply with a complete sentence in {target_language}?"),
                    "tone": parsed.get("tone", "friendly")
                }
                if scenario and isinstance(parsed.get("goals_completed"), list):
                    result_payload["goals_completed"] = [bool(v) for v in parsed["goals_completed"]]
                return agent_thought, result_payload
            except Exception as e:
                print(f"[PartnerAgent Gemini fallback]: {e}")

        # Intelligent local fallback
        agent_thought = f"Analyzed '{user_message}'. Formulated level-adaptive reply in {target_language} emphasizing conversational rhythm."
        
        lang_replies = {
            "Spanish": {
                "reply": f"¡Hola! Qué gusto saludarte. Me alegra mucho practicar contigo en español hoy.",
                "translation": "Hello! Nice to greet you. I am very glad to practice Spanish with you today.",
                "tone": "welcoming"
            },
            "French": {
                "reply": f"Bonjour ! C'est un réel plaisir d'échanger avec vous en français aujourd'hui.",
                "translation": "Hello! It is a real pleasure to chat with you in French today.",
                "tone": "warm"
            },
            "German": {
                "reply": f"Hallo! Es freut mich sehr, heute mit dir auf Deutsch zu üben.",
                "translation": "Hello! I am very glad to practice German with you today.",
                "tone": "encouraging"
            },
            "Japanese": {
                "reply": f"こんにちは！今日一緒に日本語を練習できてとても嬉しいです。",
                "translation": "Hello! I am very happy to practice Japanese together with you today.",
                "tone": "polite"
            },
            "Mandarin": {
                "reply": f"你好！今天非常高兴能和你一起练习中文。",
                "translation": "Hello! I am very glad to practice Chinese with you today.",
                "tone": "encouraging"
            },
            "Italian": {
                "reply": f"Ciao! Che piacere salutarti. Sono molto felice di fare conversazione in italiano con te oggi.",
                "translation": "Hello! What a pleasure to greet you. I am very happy to practice Italian with you today.",
                "tone": "enthusiastic"
            },
            "Portuguese": {
                "reply": f"Olá! Que bom falar com você. Estou muito animado para praticar português juntos hoje.",
                "translation": "Hello! Great to talk to you. I am very excited to practice Portuguese together today.",
                "tone": "warm"
            },
            "Korean": {
                "reply": f"안녕하세요! 만나서 반가워요. 오늘 저와 함께 한국어를 연습해 봐요.",
                "translation": "Hello! Nice to meet you. Let's practice Korean together today.",
                "tone": "polite"
            },
            "Russian": {
                "reply": f"Здравствуйте! Очень рад с вами познакомиться. Давайте попрактикуемся в русском языке сегодня.",
                "translation": "Hello! Very glad to meet you. Let's practice Russian together today.",
                "tone": "friendly"
            },
            "Arabic": {
                "reply": f"أهلاً وسهلاً بك! يسعدني جداً أن أتدرب معك على اللغة العربية اليوم.",
                "translation": "Welcome! I am very delighted to practice Arabic with you today.",
                "tone": "courteous"
            },
            "Hindi": {
                "reply": f"नमस्ते! आपसे मिलकर बहुत खुशी हुई। आज हम साथ में हिन्दी का अभ्यास करेंगे।",
                "translation": "Hello! Very pleased to meet you. Today we will practice Hindi together.",
                "tone": "welcoming"
            },
            "Turkish": {
                "reply": f"Merhaba! Sizinle tanıştığıma çok memnun oldum. Bugün birlikte Türkçe pratik yapalım.",
                "translation": "Hello! Very nice to meet you. Let's practice Turkish together today.",
                "tone": "friendly"
            },
            "Dutch": {
                "reply": f"Hallo! Wat leuk om met je te praten. Laten we vandaag samen Nederlands oefenen.",
                "translation": "Hello! How nice to talk to you. Let's practice Dutch together today.",
                "tone": "cheerful"
            },
            "Vietnamese": {
                "reply": f"Xin chào bạn! Rất vui được nói chuyện với bạn. Hôm nay chúng mình cùng luyện tiếng Việt nhé.",
                "translation": "Hello! Very nice to chat with you. Today let's practice Vietnamese together.",
                "tone": "encouraging"
            }
        }
        
        selected = lang_replies.get(target_language, {
            "reply": f"Hello! Let's continue practicing {target_language} together.",
            "translation": f"Hello! Let's continue practicing {target_language} together.",
            "tone": "friendly"
        })

        selected["tutor_praise"] = "Excellent job engaging in conversational practice!"
        selected["tutor_challenge"] = f"Tell me about your favorite hobby or what you did today in {target_language}."

        return agent_thought, selected
