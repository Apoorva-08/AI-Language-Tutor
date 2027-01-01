import json
import os
from typing import Dict, Any, Tuple
from maf.base import BaseAgent
import google.generativeai as genai

class VocabCoachAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            agent_id="vocab_coach_agent",
            agent_name="Vocabulary & Lexicon Coach",
            role="Lexical Density & CEFR Progression Strategist",
            description="Curates target vocabulary, phonetic/IPA guidance, and smart continuation options.",
            icon="BookOpen",
            color_theme="amber"
        )

    async def run(self, context: Dict[str, Any]) -> Tuple[str, Dict[str, Any]]:
        target_language = context.get("target_language", "Spanish")
        level = context.get("proficiency_level", "Beginner")
        user_message = context.get("message", "")
        partner_reply = context.get("partner_reply", "")

        thought = f"Selecting high-retention vocabulary and 3 contextual response scaffolds in {target_language} for {level} level."

        api_key = os.getenv("GEMINI_API_KEY")
        if api_key and not api_key.startswith("your_"):
            try:
                system_instruction = f"""
You are the Vocabulary & Lexicon Coach Agent in a Multi-Agent Language Framework.
Target Language: {target_language}
Learner Level: {level}
Partner's latest reply: {partner_reply}

Your task:
1. Extract 2-3 essential vocabulary terms or phrases from the conversation turn.
2. Provide accurate pronunciation guides (phonetic / IPA) and English translations.
3. Suggest the CEFR level for each word (e.g. A1, A2, B1, B2).
4. Provide exactly 3 diverse, natural suggested replies the learner can use next in {target_language}.

Respond strictly in JSON:
{{
  "thought_summary": "1-sentence on lexical curation and progression choices",
  "cefr_assessment": "A1 | A2 | B1 | B2 | C1",
  "vocabulary": [
    {{
      "word": "word or phrase",
      "meaning": "English translation",
      "pronunciation": "phonetic guide",
      "cefr_level": "A1"
    }}
  ],
  "suggestions": [
    "Suggested reply 1 in {target_language}",
    "Suggested reply 2 in {target_language}",
    "Suggested reply 3 in {target_language}"
  ]
}}
"""
                model = genai.GenerativeModel(
                    model_name=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
                    generation_config={"response_mime_type": "application/json"},
                    system_instruction=system_instruction
                )

                res = await model.generate_content_async([{"role": "user", "parts": [user_message + "\nPartner: " + partner_reply]}])
                raw = res.text.strip()
                if raw.startswith("```json"):
                    raw = raw[7:]
                if raw.endswith("```"):
                    raw = raw[:-3]
                parsed = json.loads(raw.strip())
                agent_thought = parsed.get("thought_summary", thought)
                return agent_thought, {
                    "cefr_assessment": parsed.get("cefr_assessment", "A1"),
                    "vocabulary": parsed.get("vocabulary", []),
                    "suggestions": parsed.get("suggestions", [])
                }
            except Exception as e:
                print(f"[VocabCoachAgent Gemini fallback]: {e}")

        # Local fallback vocabulary & scaffolding
        vocab_presets = {
            "Spanish": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "Mucho gusto", "meaning": "Nice to meet you", "pronunciation": "MOO-choh GOO-stoh", "cefr_level": "A1"},
                    {"word": "Practicar", "meaning": "To practice", "pronunciation": "prahk-tee-KAHR", "cefr_level": "A1"},
                    {"word": "Por supuesto", "meaning": "Of course / naturally", "pronunciation": "por soo-PWEHS-toh", "cefr_level": "A2"}
                ],
                "suggestions": [
                    "¿De dónde eres? (Where are you from?)",
                    "¿Qué me recomiendas hacer hoy? (What do you recommend I do today?)",
                    "Quiero aprender más palabras en español. (I want to learn more Spanish words.)"
                ]
            },
            "French": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "Enchanté(e)", "meaning": "Pleased to meet you", "pronunciation": "ahn-shahn-TAY", "cefr_level": "A1"},
                    {"word": "S'il vous plaît", "meaning": "Please (formal/polite)", "pronunciation": "seel voo PLEH", "cefr_level": "A1"},
                    {"word": "D'accord", "meaning": "Alright / Okay", "pronunciation": "dah-KOR", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "Comment vous vous appelez ? (What is your name?)",
                    "Je voudrais un café, s'il vous plaît. (I would like a coffee, please.)",
                    "Pouvez-vous répéter plus lentement ? (Can you repeat more slowly?)"
                ]
            },
            "German": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "Freut mich", "meaning": "Pleased to meet you", "pronunciation": "froit mish", "cefr_level": "A1"},
                    {"word": "Danke schön", "meaning": "Thank you very much", "pronunciation": "DAHN-kuh shurn", "cefr_level": "A1"},
                    {"word": "Natürlich", "meaning": "Naturally / Of course", "pronunciation": "nah-TOOR-lish", "cefr_level": "A2"}
                ],
                "suggestions": [
                    "Wie geht es Ihnen? (How are you doing?)",
                    "Ich möchte Deutsch lernen. (I would like to learn German.)",
                    "Können Sie mir helfen? (Can you help me?)"
                ]
            },
            "Japanese": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "はじめまして (Hajimemashite)", "meaning": "Nice to meet you", "pronunciation": "ha-jee-meh-mah-shee-teh", "cefr_level": "A1"},
                    {"word": "お願いします (Onegaishimasu)", "meaning": "Please / If you would", "pronunciation": "oh-neh-guy-she-mass", "cefr_level": "A1"},
                    {"word": "ありがとうございます (Arigatou gozaimasu)", "meaning": "Thank you very much", "pronunciation": "ah-ree-gah-toe go-zah-ee-mass", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "お名前は何ですか？ (What is your name?)",
                    "おすすめは何ですか？ (What do you recommend?)",
                    "ゆっくり話してください。 (Please speak slowly.)"
                ]
            },
            "Mandarin": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "很高兴认识你 (Hěn gāoxìng rènshi nǐ)", "meaning": "Very glad to meet you", "pronunciation": "hen gao-shing ren-shr nee", "cefr_level": "A1"},
                    {"word": "请问 (Qǐngwèn)", "meaning": "Excuse me / May I ask", "pronunciation": "cheeng-wen", "cefr_level": "A1"},
                    {"word": "谢谢 (Xièxie)", "meaning": "Thank you", "pronunciation": "shyeh-shyeh", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "你叫什么名字？ (What is your name?)",
                    "你可以帮我吗？ (Can you help me?)",
                    "我想学更多中文。 (I want to learn more Chinese.)"
                ]
            },
            "Italian": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "Piacere", "meaning": "Nice to meet you", "pronunciation": "pyah-CHEH-reh", "cefr_level": "A1"},
                    {"word": "Per favore", "meaning": "Please", "pronunciation": "per fah-VOH-reh", "cefr_level": "A1"},
                    {"word": "Grazie mille", "meaning": "Thank you very much", "pronunciation": "GRAHT-syeh MEEL-leh", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "Come ti chiami? (What is your name?)",
                    "Vorrei ordinare un caffè. (I would like to order a coffee.)",
                    "Puoi ripetere lentamente? (Can you repeat slowly?)"
                ]
            },
            "Portuguese": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "Prazer em conhecer", "meaning": "Pleasure to meet you", "pronunciation": "prah-ZEHR em co-nye-SEHR", "cefr_level": "A1"},
                    {"word": "Por favor", "meaning": "Please", "pronunciation": "poor fah-VOHR", "cefr_level": "A1"},
                    {"word": "Muito obrigado", "meaning": "Thank you very much", "pronunciation": "MOOY-too oh-bree-GAH-doo", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "Como você se chama? (What is your name?)",
                    "Onde fica a praia? (Where is the beach?)",
                    "Gostaria de praticar mais. (I would like to practice more.)"
                ]
            },
            "Korean": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "반갑습니다 (Bangapseumnida)", "meaning": "Nice to meet you", "pronunciation": "bahn-gahp-seum-nee-dah", "cefr_level": "A1"},
                    {"word": "감사합니다 (Gamsahamnida)", "meaning": "Thank you", "pronunciation": "gahm-sah-hahm-nee-dah", "cefr_level": "A1"},
                    {"word": "주세요 (Juseyo)", "meaning": "Please give me", "pronunciation": "joo-seh-yoh", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "이름이 무엇인가요? (What is your name?)",
                    "이거 얼마예요? (How much is this?)",
                    "한국 음식 추천해 주세요. (Please recommend Korean food.)"
                ]
            },
            "Russian": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "Приятно познакомиться", "meaning": "Nice to meet you", "pronunciation": "pree-YAHT-nah pahz-nah-KOH-mee-tsa", "cefr_level": "A1"},
                    {"word": "Пожалуйста", "meaning": "Please / You're welcome", "pronunciation": "pah-ZHAH-loo-stah", "cefr_level": "A1"},
                    {"word": "Большое спасибо", "meaning": "Thank you very much", "pronunciation": "bahl'-SHOH-yeh spah-SEE-bah", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "Как вас зовут? (What is your name?)",
                    "Где находится метро? (Where is the metro?)",
                    "Я изучаю русский язык. (I am learning Russian.)"
                ]
            },
            "Arabic": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "تشرفت بمعرفتك (Tasharraftu bima'rifatik)", "meaning": "Honored to meet you", "pronunciation": "tah-shar-raf-too bee-ma'ri-fah-tik", "cefr_level": "A1"},
                    {"word": "من فضلك (Min fadlik)", "meaning": "Please", "pronunciation": "min fad-leek", "cefr_level": "A1"},
                    {"word": "شكراً جزيلاً (Shukran jazilan)", "meaning": "Thank you very much", "pronunciation": "shook-rahn jah-zee-lahn", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "ما اسمك؟ (What is your name?)",
                    "كيف حالك اليوم؟ (How are you today?)",
                    "أريد أن أتعلم المزيد من الكلمات. (I want to learn more words.)"
                ]
            },
            "Hindi": {
                "cefr_assessment": "A1",
                "vocabulary": [
                    {"word": "आपसे मिलकर खुशी हुई (Aapse milkar khushi hui)", "meaning": "Pleased to meet you", "pronunciation": "aap-say mil-kar khoo-shee hoo-ee", "cefr_level": "A1"},
                    {"word": "कृपया (Kripya)", "meaning": "Please", "pronunciation": "krip-yah", "cefr_level": "A1"},
                    {"word": "बहुत धन्यवाद (Bahut dhanyavaad)", "meaning": "Thank you very much", "pronunciation": "bah-hoot dhan-yah-vaad", "cefr_level": "A1"}
                ],
                "suggestions": [
                    "आपका नाम क्या है? (What is your name?)",
                    "यह कितने का है? (How much is this?)",
                    "मुझे भारतीय खाना बहुत पसंद है। (I like Indian food very much.)"
                ]
            }
        }

        fallback_data = vocab_presets.get(target_language, {
            "cefr_assessment": "A1",
            "vocabulary": [
                {"word": "Greeting", "meaning": "Hello / Welcome", "pronunciation": "standard", "cefr_level": "A1"}
            ],
            "suggestions": [
                "Tell me more about this language.",
                "How do you say thank you?",
                "Let's practice ordering food."
            ]
        })

        agent_thought = f"Selected {len(fallback_data['vocabulary'])} key CEFR {fallback_data['cefr_assessment']} terms and 3 interactive response prompts."
        return agent_thought, fallback_data
