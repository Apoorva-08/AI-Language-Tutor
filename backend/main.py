import os
import json
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import google.generativeai as genai
from maf.orchestrator import MAFOrchestrator

# Load environment variables
load_dotenv()

# Initialize Multi-Agent Framework (MAF) Orchestrator
maf_orchestrator = MAFOrchestrator()

# Setup FastAPI App
app = FastAPI(
    title="LLM Language Tutor API",
    description="Backend API for the React-FastAPI Language Learning Tutor app powered by Gemini.",
    version="1.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini API
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)
    print("Gemini API key loaded and configured.")
else:
    print("WARNING: GEMINI_API_KEY is not set. API will return 401 errors for AI features.")

# Suggested Presets Data - Comprehensive Real-World Global Languages
SUGGESTED_LANGUAGES = [
    # Romance Languages
    {"code": "es", "name": "Spanish", "native_name": "Español", "flag": "🇪🇸", "region": "Americas & Europe", "speakers": "548 Million", "greeting": "¡Hola!", "topics": ["Tapas & Dining", "Travel & Directions", "Greetings & Small Talk", "Shopping & Markets", "Latin Music & Arts"]},
    {"code": "fr", "name": "French", "native_name": "Français", "flag": "🇫🇷", "region": "Europe & Africa", "speakers": "274 Million", "greeting": "Bonjour !", "topics": ["At the Café", "Asking Directions", "Meeting People", "Booking a Hotel", "Cinema & Literature"]},
    {"code": "it", "name": "Italian", "native_name": "Italiano", "flag": "🇮🇹", "region": "Europe", "speakers": "85 Million", "greeting": "Ciao!", "topics": ["Ordering at a Trattoria", "Wine & Gelato", "Art & Architecture", "Train Travel", "Family & Hobbies"]},
    {"code": "pt", "name": "Portuguese", "native_name": "Português", "flag": "🇧🇷", "region": "Americas & Europe", "speakers": "260 Million", "greeting": "Olá!", "topics": ["Ordering at a Kiosk", "Beach & Music", "Carnaval & Festivals", "Daily Routines", "Directions & Sightseeing"]},
    {"code": "ro", "name": "Romanian", "native_name": "Română", "flag": "🇷🇴", "region": "Europe", "speakers": "28 Million", "greeting": "Salut!", "topics": ["Traditional Markets", "Castles & History", "Travel & Transit", "Everyday Life", "Cuisine"]},

    # Germanic Languages
    {"code": "en", "name": "English", "native_name": "English", "flag": "🇬🇧", "region": "Global", "speakers": "1.5 Billion", "greeting": "Hello!", "topics": ["Casual Conversation", "Business English", "Travel & Airports", "Dining Out", "Job Interviews"]},
    {"code": "de", "name": "German", "native_name": "Deutsch", "flag": "🇩🇪", "region": "Europe", "speakers": "135 Million", "greeting": "Guten Tag!", "topics": ["At the Train Station", "Ordering Food & Beer", "Making Friends", "Doctor's Visit", "Workplace Culture"]},
    {"code": "nl", "name": "Dutch", "native_name": "Nederlands", "flag": "🇳🇱", "region": "Europe", "speakers": "30 Million", "greeting": "Hallo!", "topics": ["Renting a Bicycle", "At the Flower Market", "Ordering Stroopwafels", "Café Conversations", "Public Transport"]},
    {"code": "sv", "name": "Swedish", "native_name": "Svenska", "flag": "🇸🇪", "region": "Europe", "speakers": "13 Million", "greeting": "Hej!", "topics": ["Fika Coffee Break", "Archipelago Travel", "Design & Culture", "Daily Conversations", "Outdoor Life"]},
    {"code": "no", "name": "Norwegian", "native_name": "Norsk", "flag": "🇳🇴", "region": "Europe", "speakers": "5.5 Million", "greeting": "Hei!", "topics": ["Hiking & Fjords", "Cabin Trip (Hytte)", "Ordering in Oslo", "Winter Sports", "Social Customs"]},
    {"code": "da", "name": "Danish", "native_name": "Dansk", "flag": "🇩🇰", "region": "Europe", "speakers": "6 Million", "greeting": "Hej!", "topics": ["Hygge Culture", "Copenhagen Biking", "Design & Bakeries", "Small Talk", "Directions"]},

    # East Asian Languages
    {"code": "ja", "name": "Japanese", "native_name": "日本語", "flag": "🇯🇵", "region": "East Asia", "speakers": "125 Million", "greeting": "こんにちは", "topics": ["Ordering Ramen", "Polite Greetings (Keigo)", "Shopping in Akihabara", "Train Stations", "Onsen Etiquette"]},
    {"code": "zh", "name": "Mandarin", "native_name": "中文", "flag": "🇨🇳", "region": "East Asia", "speakers": "1.1 Billion", "greeting": "你好！", "topics": ["Ordering Dim Sum", "Taxi Rides", "Bargaining at Markets", "High-Speed Rail", "Introductions"]},
    {"code": "ko", "name": "Korean", "native_name": "한국어", "flag": "🇰🇷", "region": "East Asia", "speakers": "82 Million", "greeting": "안녕하세요!", "topics": ["Korean BBQ & Dining", "Convenience Stores", "K-Pop & Dramas", "Hongdae Nightlife", "Polite Speech"]},

    # Slavic & Eastern European Languages
    {"code": "ru", "name": "Russian", "native_name": "Русский", "flag": "🇷🇺", "region": "Europe & Central Asia", "speakers": "258 Million", "greeting": "Здравствуйте!", "topics": ["Metro Navigation", "Ordering Blini & Tea", "Russian Literature", "Family Traditions", "Weather & Seasons"]},
    {"code": "pl", "name": "Polish", "native_name": "Polski", "flag": "🇵🇱", "region": "Europe", "speakers": "45 Million", "greeting": "Cześć!", "topics": ["Ordering Pierogi", "Old Town Krakow", "Greetings & Small Talk", "Travel in Poland", "History & Heritage"]},
    {"code": "uk", "name": "Ukrainian", "native_name": "Українська", "flag": "🇺🇦", "region": "Europe", "speakers": "40 Million", "greeting": "Привіт!", "topics": ["Traditional Cuisine", "Kyiv Sightseeing", "Music & Folklore", "Hospitality", "Everyday Life"]},
    {"code": "cs", "name": "Czech", "native_name": "Čeština", "flag": "🇨🇿", "region": "Europe", "speakers": "13 Million", "greeting": "Ahoj!", "topics": ["Prague Pub Culture", "Castles & Towns", "Transit & Trains", "Cultural Manners", "Traditional Food"]},
    {"code": "el", "name": "Greek", "native_name": "Ελληνικά", "flag": "🇬🇷", "region": "Europe", "speakers": "13.5 Million", "greeting": "Γειά σας!", "topics": ["Island Hopping", "Taverna Dining", "Ancient Sites", "Coffee Culture", "Local Etiquette"]},

    # Middle Eastern, Turkic & Semitic Languages
    {"code": "ar", "name": "Arabic", "native_name": "العربية", "flag": "🇸🇦", "region": "Middle East & Africa", "speakers": "420 Million", "greeting": "مرحباً!", "topics": ["Souk Bargaining", "Arabian Hospitality", "Coffee & Dates", "Directions & Transit", "Cultural Etiquette"]},
    {"code": "tr", "name": "Turkish", "native_name": "Türkçe", "flag": "🇹🇷", "region": "Middle East & Europe", "speakers": "88 Million", "greeting": "Merhaba!", "topics": ["Grand Bazaar Shopping", "Turkish Tea & Coffee", "Ordering Kebabs & Baklava", "Bosphorus Ferries", "Hospitality"]},
    {"code": "fa", "name": "Persian", "native_name": "فارسی", "flag": "🇮🇷", "region": "Middle East", "speakers": "70 Million", "greeting": "سلام!", "topics": ["Persian Poetry & Art", "Taarof Etiquette", "Tea & Persian Cuisine", "Bazaars", "Historical Cities"]},
    {"code": "he", "name": "Hebrew", "native_name": "עברית", "flag": "🇮🇱", "region": "Middle East", "speakers": "9 Million", "greeting": "שלום!", "topics": ["Tel Aviv Beach & Cafés", "Shuk Carmel Market", "Direct Communication", "Technology & Innovation", "History"]},

    # South Asian Languages
    {"code": "hi", "name": "Hindi", "native_name": "हिन्दी", "flag": "🇮🇳", "region": "South Asia", "speakers": "610 Million", "greeting": "नमस्ते!", "topics": ["Street Food (Chaat)", "Bazaars & Auto-Rickshaws", "Bollywood & Festivals", "Polite Registers (Aap)", "Family Gatherings"]},
    {"code": "bn", "name": "Bengali", "native_name": "বাংলা", "flag": "🇧🇩", "region": "South Asia", "speakers": "270 Million", "greeting": "নমস্কার!", "topics": ["Kolkata Sweets & Tea", "Literature & Music", "Fish Markets & Cuisine", "Festivals (Durga Puja)", "Transit"]},
    {"code": "ur", "name": "Urdu", "native_name": "اردو", "flag": "🇵🇰", "region": "South Asia", "speakers": "230 Million", "greeting": "السلام علیکم", "topics": ["Urdu Poetry (Shayari)", "Biryani & Dining", "Polite Address (Aadab)", "Cultural Traditions", "Travel"]},
    {"code": "pa", "name": "Punjabi", "native_name": "ਪੰਜਾਬੀ", "flag": "🇮🇳", "region": "South Asia", "speakers": "125 Million", "greeting": "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ", "topics": ["Hospitality & Food", "Music & Bhangra", "Festivals", "Farming & Countryside", "Daily Life"]},

    # Southeast Asian & Austronesian Languages
    {"code": "vi", "name": "Vietnamese", "native_name": "Tiếng Việt", "flag": "🇻🇳", "region": "Southeast Asia", "speakers": "85 Million", "greeting": "Xin chào!", "topics": ["Street Food & Phở", "Coffee Culture (Cà phê trứng)", "Motorbike & Traffic", "Night Markets", "Pronouns & Respect"]},
    {"code": "th", "name": "Thai", "native_name": "ภาษาไทย", "flag": "🇹🇭", "region": "Southeast Asia", "speakers": "70 Million", "greeting": "สวัสดีครับ/ค่ะ", "topics": ["Street Food & Pad Thai", "Wai Greeting & Politeness", "Night Markets & Bargaining", "Temples & Culture", "Island Travel"]},
    {"code": "id", "name": "Indonesian", "native_name": "Bahasa Indonesia", "flag": "🇮🇩", "region": "Southeast Asia", "speakers": "200 Million", "greeting": "Halo!", "topics": ["Warung Dining", "Bali & Island Travel", "Batik & Markets", "Polite Introductions", "Public Transport"]},
    {"code": "tl", "name": "Tagalog", "native_name": "Tagalog", "flag": "🇵🇭", "region": "Southeast Asia", "speakers": "82 Million", "greeting": "Kamusta!", "topics": ["Jeepney Commuting", "Fiestas & Hospitality", "Ordering Halo-Halo", "Respect Words (Po/Opo)", "Family Life"]},

    # African Languages
    {"code": "sw", "name": "Swahili", "native_name": "Kiswahili", "flag": "🇰🇪", "region": "Africa", "speakers": "100 Million", "greeting": "Hujambo / Habari!", "topics": ["Safari & Wildlife", "Greetings & Community", "Coastal Food & Spices", "Market Bargaining", "Music & Heritage"]}
]

ROLEPLAY_SCENARIOS = {
    "Spanish": [
        {
            "id": "es_cafe",
            "title": "Ordering Tapas in Barcelona",
            "description": "You are at a local tapas bar in Barcelona. Order food, ask what they recommend, ask for a drink, and request the bill.",
            "character_name": "Mateo (El camarero)",
            "goals": [
                "Greet the waiter politely in Spanish",
                "Ask for a recommendation (¿Qué recomienda?)",
                "Order at least two different tapas and a drink",
                "Ask for the bill (La cuenta, por favor)"
            ]
        },
        {
            "id": "es_hotel",
            "title": "Checking into a Madrid Hotel",
            "description": "You arrived at your hotel in Madrid. Talk to the receptionist, confirm your reservation, ask about breakfast hours, and get your key.",
            "character_name": "Lucía (La recepcionista)",
            "goals": [
                "State that you have a reservation",
                "Spell your name if asked or provide it clearly",
                "Ask what time breakfast is served",
                "Thank them and ask for the room key"
            ]
        }
    ],
    "French": [
        {
            "id": "fr_cafe",
            "title": "At a Paris Café",
            "description": "Sit down at a classic Parisian café. Order a coffee and croissant, ask where the restroom is, and pay the server.",
            "character_name": "Jean-Pierre (Le serveur)",
            "goals": [
                "Greet with 'Bonjour' or 'Bonsoir' depending on context",
                "Order a coffee ('un café') and a croissant",
                "Ask for the location of the restrooms ('Où sont les toilettes?')",
                "Ask to pay ('L'addition, s'il vous plaît')"
            ]
        },
        {
            "id": "fr_market",
            "title": "Buying Cheese at a French Market",
            "description": "You are at an open-air market in Provence. Speak to the cheesemonger, ask about local cheeses, buy 200g of Brie, and pay.",
            "character_name": "Adèle (La marchande)",
            "goals": [
                "Ask which cheese is local or recommended",
                "Ask to buy 200 grams of Brie ('deux cents grammes de Brie')",
                "Ask how much it costs in total",
                "Say thank you and goodbye ('Merci, bonne journée')"
            ]
        }
    ],
    "Italian": [
        {
            "id": "it_trattoria",
            "title": "Dinner at a Roman Trattoria",
            "description": "You are sitting at an authentic trattoria in Trastevere, Rome. Ask about fresh daily pasta specials, order wine, and ask for the check.",
            "character_name": "Marco (Il cameriere)",
            "goals": [
                "Greet with 'Buonasera'",
                "Ask for a table for two ('Un tavolo per due, per favore')",
                "Ask about the house pasta special ('Qual è la pasta del giorno?')",
                "Order sparkling water and request the bill ('Il conto, per favore')"
            ]
        },
        {
            "id": "it_gelato",
            "title": "Ordering Gelato in Florence",
            "description": "You walked into a famous Florentine artisanal gelateria. Choose cup or cone, pick two flavors, and ask how much it is.",
            "character_name": "Chiara (La gelataia)",
            "goals": [
                "State if you want a cup (coppetta) or cone (cono)",
                "Pick two traditional Italian flavors (e.g., pistacchio, stracciatella)",
                "Ask for whipped cream on top ('Panna montata?')",
                "Pay and say thank you ('Grazie mille')"
            ]
        }
    ],
    "German": [
        {
            "id": "de_station",
            "title": "Buying a Train Ticket in Munich",
            "description": "You are at the Munich Hauptbahnhof. Ask the ticket agent for a ticket to Berlin, find out which platform (Gleis) it departs from, and verify if it is direct.",
            "character_name": "Herr Schmidt (Bahnbeamter)",
            "goals": [
                "Greet the ticket agent and ask for a ticket to Berlin",
                "Ask if the train is direct ('Ist das ein Direktzug?')",
                "Ask which platform it leaves from ('Von welchem Gleis fährt der Zug ab?')",
                "Wish them a good day ('Schönen Tag noch')"
            ]
        },
        {
            "id": "de_bakery",
            "title": "Morning at a Berlin Bakery (Bäckerei)",
            "description": "Order fresh bread rolls (Brötchen) and a coffee for breakfast.",
            "character_name": "Frau Weber (Bäckerin)",
            "goals": [
                "Greet politely with 'Guten Morgen'",
                "Order two rolls ('Zwei Brötchen, bitte')",
                "Order a cappuccino with oat milk",
                "Pay and say 'Tschüss'"
            ]
        }
    ],
    "Portuguese": [
        {
            "id": "pt_kiosk",
            "title": "Ordering at a Copacabana Beach Kiosk",
            "description": "You are relaxing on the beach in Rio de Janeiro. Order chilled coconut water (água de coco) and grilled cheese (queijo coalho).",
            "character_name": "Thiago (O quiosqueiro)",
            "goals": [
                "Say hello warmly with 'Oi, tudo bem?'",
                "Ask for a fresh cold coconut ('Uma água de coco bem gelada, por favor')",
                "Order a beach snack",
                "Ask for the bill and pay with card ('Pode passar no cartão?')"
            ]
        }
    ],
    "Japanese": [
        {
            "id": "ja_ramen",
            "title": "Ordering Ramen in Tokyo",
            "description": "You are at a cozy ramen shop in Shinjuku. Order ramen, request it extra spicy, ask for water, and say it was delicious.",
            "character_name": "Kenji (Tenin - Shop Staff)",
            "goals": [
                "Order ramen ('Ramen wo kudasai')",
                "Ask for water ('Omizu wo kudasai')",
                "Request extra spicy or customized option",
                "Express appreciation after eating ('Gochisousama deshita')"
            ]
        },
        {
            "id": "ja_convenience",
            "title": "At a Tokyo Konbini (7-Eleven)",
            "description": "Buy an onigiri snack, request to have it heated up, and ask for chopsticks.",
            "character_name": "Yuki (Clerk)",
            "goals": [
                "Greet and bring items to the register",
                "Ask to heat up the bento ('Atatamete kudasai')",
                "Decline a plastic bag politely ('Fukuro wa kekkou desu')",
                "Say thank you ('Arigatou gozaimasu')"
            ]
        }
    ],
    "Mandarin": [
        {
            "id": "zh_taxi",
            "title": "Taking a Taxi in Beijing",
            "description": "You get into a taxi in Beijing. Tell the driver your destination, ask how long it will take, and check the fare.",
            "character_name": "Master Wang (Siji - Driver)",
            "goals": [
                "Tell the driver your destination ('Wo yao qu...')",
                "Ask how long it will take ('Xuyao duo chang shijian?')",
                "Ask how much it will cost roughly",
                "Thank the driver and say goodbye ('Xiexie, zaijian')"
            ]
        },
        {
            "id": "zh_dimsum",
            "title": "Dim Sum in Guangzhou",
            "description": "Order traditional Cantonese steamed dumplings and jasmine tea.",
            "character_name": "Auntie Lin (Server)",
            "goals": [
                "Greet and ask for tea ('Qing gei wo yihu molihua cha')",
                "Order dumplings ('Wo xiang yao xia jiao he shaomai')",
                "Ask for the check ('Maimdan, xiexie')",
                "Compliment the food ('Hen hao chi')"
            ]
        }
    ],
    "Korean": [
        {
            "id": "ko_bbq",
            "title": "Korean BBQ Night in Seoul",
            "description": "You are at a bustling Samgyeopsal (pork belly) restaurant in Hongdae. Order meat, ask for side dish refills, and request the check.",
            "character_name": "Min-ho (Server / Sajangnim)",
            "goals": [
                "Call the server politely ('Jeogiyo!')",
                "Order two servings of Samgyeopsal ('Samgyeopsal inbun juseyo')",
                "Ask for more kimchi refill ('Kimchi deo juseyo')",
                "Ask to pay ('Gyesanhalgeyo, gamsahamnida')"
            ]
        }
    ],
    "Arabic": [
        {
            "id": "ar_souk",
            "title": "Bargaining at the Old City Souk",
            "description": "You are shopping for fragrant spices and handmade souvenirs in an authentic marketplace.",
            "character_name": "Tariq (Shop Merchant)",
            "goals": [
                "Greet warmly with 'As-salamu alaykum'",
                "Inquire about the price of saffron or frankincense ('Bikam hatha?')",
                "Politely negotiate for a better price ('Hal yumkin takhfeed al-si'r?')",
                "Conclude the purchase with 'Shukran jazilan'"
            ]
        }
    ],
    "Russian": [
        {
            "id": "ru_metro",
            "title": "Navigating the Moscow Metro",
            "description": "You are at the ornate Mayakovskaya station. Ask an information officer how to transfer lines to Red Square.",
            "character_name": "Svetlana (Information Attendant)",
            "goals": [
                "Greet with formal 'Здравствуйте'",
                "Ask how to get to Red Square ('Kak doekhat do Krasnoy Ploshchadi?')",
                "Ask which platform to take ('S kakoy platformy poezd?')",
                "Thank them ('Spasibo bol'shoe')"
            ]
        }
    ],
    "Hindi": [
        {
            "id": "hi_streetfood",
            "title": "Ordering Chaat in Old Delhi",
            "description": "Visit a famous street food vendor in Chandni Chowk. Order crispy Pani Puri, ask for extra mint chutney, and specify mild spice.",
            "character_name": "Ramesh (Chaat Wala)",
            "goals": [
                "Greet politely with 'Namaste'",
                "Order a plate of Pani Puri ('Ek plate Pani Puri dena')",
                "Ask for medium spice and sweet chutney ('Kam teekha aur meethi chutney dalna')",
                "Ask for the bill ('Kitne paise hue?')"
            ]
        }
    ],
    "Turkish": [
        {
            "id": "tr_bazaar",
            "title": "Tea & Spices at Istanbul Grand Bazaar",
            "description": "Sit down for traditional apple tea and shop for Turkish delight with a friendly shopkeeper.",
            "character_name": "Emre (Esnaf - Merchant)",
            "goals": [
                "Greet with 'Merhaba, kolay gelsin'",
                "Accept a cup of Turkish tea ('Çay için teşekkürler')",
                "Sample and order 250g of pistachio Turkish delight",
                "Wish them a good business day ('Hayırlı işler')"
            ]
        }
    ]
}

# Helper to get default scenarios if language doesn't have custom ones
DEFAULT_SCENARIO_LIST = [
    {
        "id": "generic_hotel",
        "title": "Hotel Reception Desk",
        "description": "Check in to your hotel, explain you have a reservation, ask about breakfast, and get your room key.",
        "character_name": "Alex (Receptionist)",
        "goals": [
            "Greet the receptionist",
            "State you have a booking",
            "Ask about breakfast timings",
            "Ask for the key"
        ]
    }
]

# Request & Response Models
class Message(BaseModel):
    role: str # 'user' or 'model' or 'assistant'
    content: str

class ChatRequest(BaseModel):
    target_language: str
    proficiency_level: str
    history: List[Message]
    message: str
    tutoring_mode: Optional[str] = "balanced"

class RoleplayRequest(BaseModel):
    target_language: str
    scenario_id: str
    history: List[Message]
    message: str

class FlashcardRequest(BaseModel):
    target_language: str
    proficiency_level: str
    topic: str

class GrammarRequest(BaseModel):
    target_language: str
    proficiency_level: str
    topic: str

def has_valid_gemini_key() -> bool:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    return bool(key) and not key.startswith("your_")

def check_gemini_key():
    if not has_valid_gemini_key():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="GEMINI_API_KEY environment variable is missing. Please set it in your backend/.env file to enable AI functionality."
        )

# Routes
@app.get("/api/status")
async def get_status():
    return {
        "status": "ok",
        "api_key_configured": has_valid_gemini_key(),
        "model": os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    }

@app.get("/api/languages")
async def get_languages():
    return SUGGESTED_LANGUAGES

@app.get("/api/roleplays")
async def get_roleplays(language: str):
    return ROLEPLAY_SCENARIOS.get(language, DEFAULT_SCENARIO_LIST)

@app.get("/api/maf/agents")
async def get_maf_agents():
    """Returns metadata for all registered agents in the Multi-Agent Framework."""
    return maf_orchestrator.get_agents_directory()

@app.post("/api/chat")
async def chat_tutor(request: ChatRequest):
    """
    MAF-Powered Chat Tutor Endpoint.
    Orchestrates Conversation Partner, Grammar Critic, Culture Guide, and Vocab Coach.
    """
    try:
        response = await maf_orchestrator.process_chat(request.model_dump())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"MAF Chat Orchestration error: {str(e)}"
        )

@app.post("/api/roleplay")
async def roleplay_tutor(request: RoleplayRequest):
    """
    MAF-Powered Roleplay Endpoint.
    Coordinates character dialogue, goal completion verification, and linguistic coaching.
    """
    try:
        # Retrieve Scenario Details
        scenarios = ROLEPLAY_SCENARIOS.get(request.target_language, DEFAULT_SCENARIO_LIST)
        scenario = next((s for s in scenarios if s["id"] == request.scenario_id), None)
        if not scenario:
            scenario = next((s for s in DEFAULT_SCENARIO_LIST if s["id"] == request.scenario_id), DEFAULT_SCENARIO_LIST[0])

        response = await maf_orchestrator.process_roleplay(request.model_dump(), scenario)
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"MAF Roleplay Orchestration error: {str(e)}"
        )

@app.post("/api/flashcards")
async def generate_flashcards(request: FlashcardRequest):
    check_gemini_key()
    
    prompt = f"""
Generate a list of 8 vocabulary flashcards for a student learning {request.target_language}.
Proficiency Level: {request.proficiency_level}
Topic: {request.topic}

For each flashcard, you must provide:
- The word or phrase in {request.target_language}.
- A pronunciation guide/spelling for English speakers.
- The English translation.
- An example sentence in {request.target_language} using the word.
- The English translation of the example sentence.

Respond strictly in JSON format matching the following schema:
{{
  "flashcards": [
    {{
      "word": "word/phrase in {request.target_language}",
      "pronunciation": "pronunciation spelling",
      "translation": "English meaning",
      "example_sentence": "Example sentence in {request.target_language}",
      "example_translation": "English translation of the example sentence"
    }}
  ]
}}
"""
    
    try:
        model = genai.GenerativeModel(
            model_name=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
            generation_config={"response_mime_type": "application/json"}
        )
        response = await model.generate_content_async(prompt)
        response_text = response.text.strip()
        
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        return json.loads(response_text)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Gemini API error: {str(e)}"
        )

@app.post("/api/grammar")
async def generate_grammar(request: GrammarRequest):
    check_gemini_key()
    
    prompt = f"""
Generate a grammar lesson and a 5-question interactive quiz for a student learning {request.target_language}.
Proficiency Level: {request.proficiency_level}
Topic/Focus: {request.topic}

Include:
1. Lesson Title
2. Clear explanation of the grammar rule/concept in English (use markdown bullet points or paragraphs, keep it concise and helpful).
3. 3 example sentences demonstrating the concept, with target sentence, translation, and a small annotation detailing why the rule applies.
4. A quiz containing 5 questions. Make a mix of 'multiple-choice' and 'fill-in-the-blank' questions.
   - For fill-in-the-blank questions, represent the blank space with three underscores '___'.
   - Provide correct answer, list of 4 options (if multiple-choice, else leave options empty), and a brief explanation in English.

Respond strictly in JSON format matching the following schema:
{{
  "lesson_title": "Lesson title",
  "explanation": "Detailed explanation of grammar concept in English",
  "examples": [
    {{
      "target": "Sentence in {request.target_language}",
      "translation": "English translation",
      "annotation": "Brief explanation of rule in context"
    }}
  ],
  "quiz": [
    {{
      "question_id": 1,
      "type": "multiple-choice" or "fill-in-the-blank",
      "question_text": "Question content (e.g. Translate 'I have' or fill in: 'Yo ___ un gato')",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_answer": "The exact string representing correct option/answer",
      "explanation": "Why this answer is correct in English"
    }}
  ]
}}
"""
    
    try:
        model = genai.GenerativeModel(
            model_name=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
            generation_config={"response_mime_type": "application/json"}
        )
        response = await model.generate_content_async(prompt)
        response_text = response.text.strip()
        
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        return json.loads(response_text)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Gemini API error: {str(e)}"
        )

# Entry point to run using: uvicorn main:app --reload
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
