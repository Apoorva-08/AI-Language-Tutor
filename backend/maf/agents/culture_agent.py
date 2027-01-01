import json
import os
from typing import Dict, Any, Tuple
from maf.base import BaseAgent
import google.generativeai as genai

class CultureAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            agent_id="culture_agent",
            agent_name="Cultural & Pragmatics Guide",
            role="Etiquette & Sociolinguistic Specialist",
            description="Evaluates social register (formal/informal), conversational pragmatics, and cultural nuances.",
            icon="Compass",
            color_theme="violet"
        )

    async def run(self, context: Dict[str, Any]) -> Tuple[str, Dict[str, Any]]:
        target_language = context.get("target_language", "Spanish")
        level = context.get("proficiency_level", "Beginner")
        user_message = context.get("message", "")
        scenario = context.get("scenario")

        thought = f"Analyzing sociolinguistic register and cultural pragmatics in {target_language} for setting."

        api_key = os.getenv("GEMINI_API_KEY")
        if api_key and not api_key.startswith("your_"):
            try:
                system_instruction = f"""
You are the Cultural & Pragmatics Guide Agent in a Multi-Agent Language Framework.
Target Language: {target_language}
Proficiency Level: {level}
Scenario context: {scenario.get('title', 'General conversation') if scenario else 'General daily conversation'}

Your task:
Analyze the learner's message for:
1. Social register (Informal / Casual vs Formal / Respectful).
2. Politeness & Cultural Pragmatics (e.g., honorifics, customary greetings, table manners, bargaining etiquette).
3. Provide a practical cultural tip or idiomatic alternative used by native speakers.

Respond strictly in JSON:
{{
  "thought_summary": "1-sentence assessment of politeness and cultural register",
  "register": "Casual | Neutral | Formal | Honorific",
  "politeness_rating": "Appropriate | Too Informal | Overly Stiff",
  "cultural_tip": "A fascinating, practical cultural or etiquette tip relevant to native speakers in this context",
  "native_idiom": {{
    "phrase": "Native expression / idiom",
    "meaning": "Literal and figurative meaning",
    "context": "When to use it"
  }}
}}
"""
                model = genai.GenerativeModel(
                    model_name=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
                    generation_config={"response_mime_type": "application/json"},
                    system_instruction=system_instruction
                )

                res = await model.generate_content_async([{"role": "user", "parts": [user_message]}])
                raw = res.text.strip()
                if raw.startswith("```json"):
                    raw = raw[7:]
                if raw.endswith("```"):
                    raw = raw[:-3]
                parsed = json.loads(raw.strip())
                agent_thought = parsed.get("thought_summary", thought)
                return agent_thought, {
                    "register": parsed.get("register", "Neutral"),
                    "politeness_rating": parsed.get("politeness_rating", "Appropriate"),
                    "cultural_tip": parsed.get("cultural_tip", ""),
                    "native_idiom": parsed.get("native_idiom", {})
                }
            except Exception as e:
                print(f"[CultureAgent Gemini fallback]: {e}")

        # Intelligent cultural presets per language
        culture_db = {
            "Spanish": {
                "register": "Casual / Friendly",
                "politeness_rating": "Appropriate",
                "cultural_tip": "In Spain and much of Latin America, small talk and greeting people with '¡Buenas!' or asking '¿Qué tal?' before immediately asking for a service creates warmth and rapport.",
                "native_idiom": {
                    "phrase": "Estar en su salsa",
                    "meaning": "To be in one's element / completely comfortable",
                    "context": "Used when someone feels right at home in a conversation or activity."
                }
            },
            "French": {
                "register": "Polite / Social",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Always begin any interaction in France with 'Bonjour' or 'Bonsoir' before asking questions or placing an order. Skipping it is considered a social faux pas.",
                "native_idiom": {
                    "phrase": "C'est du gâteau",
                    "meaning": "It's a piece of cake / very easy",
                    "context": "Use when expressing that a task or lesson is effortless."
                }
            },
            "German": {
                "register": "Neutral / Courteous",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Directness in German conversation is valued as honesty and efficiency rather than rudeness. Punctuality and clear communication are signs of respect.",
                "native_idiom": {
                    "phrase": "Daumen drücken",
                    "meaning": "To press thumbs (equivalent to crossing fingers)",
                    "context": "Used to wish someone good luck."
                }
            },
            "Japanese": {
                "register": "Teinei (Polite / Desu-Masu)",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Using polite verb endings (-desu, -masu) with a slight bow or respectful tone signals humility and consideration for your conversation partner.",
                "native_idiom": {
                    "phrase": "一期一会 (Ichigo Ichie)",
                    "meaning": "Once in a lifetime encounter",
                    "context": "Cherishing each moment and conversation as unique."
                }
            },
            "Mandarin": {
                "register": "Courteous",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Politeness in Chinese culture often involves mutual hospitality and modest deflection of compliments (e.g., saying '哪里哪里 - Nǎlǐ nǎlǐ' when praised).",
                "native_idiom": {
                    "phrase": "循序渐进 (Xún xù jiàn jìn)",
                    "meaning": "Step-by-step gradual progress",
                    "context": "Reflects the ideal philosophy of language study."
                }
            },
            "Italian": {
                "register": "Warm & Expressive",
                "politeness_rating": "Appropriate",
                "cultural_tip": "In Italy, making a good impression ('fare una bella figura') is deeply valued. Use formal 'Lei' with elders and shopkeepers until they invite you to use 'tu'. Remember that cappuccino is traditionally enjoyed in the morning, not after lunch or dinner!",
                "native_idiom": {
                    "phrase": "In bocca al lupo",
                    "meaning": "Into the wolf's mouth (Good luck!)",
                    "context": "Traditional wish of good fortune; reply with 'Crepi il lupo!' (May the wolf die!), never 'grazie'."
                }
            },
            "Portuguese": {
                "register": "Warm & Welcoming",
                "politeness_rating": "Appropriate",
                "cultural_tip": "In Brazil, greetings are warm and expressive, often using 'Tudo bem?' (All good?) to open conversations. In Portugal, formal pronouns (o senhor / a senhora) are used more frequently in public services.",
                "native_idiom": {
                    "phrase": "Tirar de letra",
                    "meaning": "To handle something effortlessly / with flying colors",
                    "context": "Used when someone masters a tricky task or learning curve easily."
                }
            },
            "Korean": {
                "register": "Jondaetmal (Polite / Respectful)",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Korean language has distinct speech registers. Always use polite endings (-yo, -nida) with new acquaintances, colleagues, and service staff. Receive and offer items with two hands as a gesture of respect.",
                "native_idiom": {
                    "phrase": "시작이 반이다 (Sijagi ban-ida)",
                    "meaning": "Starting is half the battle",
                    "context": "Encouragement when embarking on a challenging new endeavor like language learning."
                }
            },
            "Arabic": {
                "register": "Courteous & Respectful",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Generosity and hospitality ('Karam') are cornerstones of Arab culture. Greetings like 'As-salamu alaykum' (Peace be upon you) carry deep respect. It is customary to accept tea or coffee when offered.",
                "native_idiom": {
                    "phrase": "على راسي (Ala rasi)",
                    "meaning": "On my head / With pleasure and utmost respect",
                    "context": "Warmly agreeing to a request or serving a guest."
                }
            },
            "Russian": {
                "register": "Formal & Respectful",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Address strangers, teachers, and superiors with formal 'Вы (Vy)' rather than informal 'Ты (Ty)'. Russian small talk is typically candid and sincere rather than superficial.",
                "native_idiom": {
                    "phrase": "Ни пуха ни пера",
                    "meaning": "Neither down nor feather (Break a leg / Good luck!)",
                    "context": "Said before an exam or challenge. The traditional answer is 'К чёрту!' (To the devil!)."
                }
            },
            "Hindi": {
                "register": "Aap (Respectful / Polite)",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Use the respectful pronoun 'आप (Aap)' instead of 'तुम (Tum)' or 'तू (Tu)'. Adding the honorific suffix '-ji' (e.g. 'Namaste-ji', 'Haan-ji') conveys warmth and respect in everyday interactions.",
                "native_idiom": {
                    "phrase": "सोने पे सुहागा (Sone pe suhaaga)",
                    "meaning": "Gold treated with borax (Icing on the cake)",
                    "context": "Something that makes a good situation even more wonderful."
                }
            },
            "Turkish": {
                "register": "Warm & Hospitable",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Turkish shopkeepers and neighbors frequently offer fresh black tea in tulip glasses ('çay'). Accepting it establishes immediate friendship. Saying 'Kolay gelsin' (May it come easy) to anyone working is polite and cherished.",
                "native_idiom": {
                    "phrase": "Tatlı dil yılanı deliğinden çıkarır",
                    "meaning": "A sweet tongue draws the snake from its hole (Kind words accomplish the impossible)",
                    "context": "Highlighting the immense power of polite and gentle communication."
                }
            },
            "Dutch": {
                "register": "Direct & Pragmatic",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Dutch communication is celebrated for its directness and equality. Cherishing cozy, pleasant moments with friends and family is summed up in the quintessential untranslatable concept of 'Gezelligheid'.",
                "native_idiom": {
                    "phrase": "Een appeltje voor de dorst",
                    "meaning": "A little apple for thirst (Saving for a rainy day)",
                    "context": "Planning wisely for the future."
                }
            },
            "Vietnamese": {
                "register": "Respectful Kinship Hierarchy",
                "politeness_rating": "Appropriate",
                "cultural_tip": "Vietnamese pronouns reflect relative age and social relationships (anh/chị/em/bác). Addressing someone with the proper respectful pronoun establishes immediate harmony and respect.",
                "native_idiom": {
                    "phrase": "Học ăn, học nói, học gói, học mở",
                    "meaning": "Learn to eat, speak, wrap, and unwrap (Learn the essentials of life)",
                    "context": "The value of continuous learning and social grace."
                }
            }
        }

        defaults = culture_db.get(target_language, {
            "register": "Neutral",
            "politeness_rating": "Appropriate",
            "cultural_tip": f"Active listening, curiosity, and cultural humility are the fastest bridges to native fluency in {target_language}.",
            "native_idiom": {
                "phrase": "Paso a paso",
                "meaning": "Step by step",
                "context": "Steady learning wins the race."
            }
        })

        agent_thought = f"Register evaluated as {defaults['register']}. Provided native sociolinguistic etiquette guidance for {target_language}."
        return agent_thought, defaults
