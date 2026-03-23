"""
Learning Path Generator - Consolidated Backend
================================================
Flask API + LLM integration + Dataset management + Database operations

Features:
  1. Auth (register/login/logout)
  2. Generate Learning Path
  3. Milestone Progress Tracking
  4. Milestone Quiz
  5. AI Adaptive Learning Path  — /api/paths/<id>/adapt
  6. Skill Gap Analysis         — /api/skill-gap
  7. AI Doubt Solver (Chatbot)  — /api/doubt-solver
  8. Project Recommendation     — /api/projects
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import json
import httpx
import pymysql
import csv
import re
import hashlib
import secrets
from functools import lru_cache
import pickle
from pathlib import Path
import numpy as np
from datetime import datetime

try:
    import faiss
    from sentence_transformers import SentenceTransformer
    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False
    print("⚠️  FAISS not available, falling back to keyword search")

load_dotenv()

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000"], supports_credentials=True)

VALID_LEVELS = {"complete_beginner", "some_experience", "intermediate", "advanced"}


# ════════════════════════════════════════════════════════════════════════════
# SECTION 1: DATABASE FUNCTIONS
# ════════════════════════════════════════════════════════════════════════════

def get_connection():
    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", 3306)),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "learning_paths"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=False,
    )


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256((salt + password).encode()).hexdigest()
    return f"{salt}:{hashed}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, hashed = stored_hash.split(":", 1)
        return hashlib.sha256((salt + password).encode()).hexdigest() == hashed
    except Exception:
        return False


def register_user(username: str, email: str, password: str) -> dict:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM users WHERE username = %s", (username,))
            if cur.fetchone():
                raise ValueError("Username already taken.")
            cur.execute("SELECT id FROM users WHERE email = %s", (email,))
            if cur.fetchone():
                raise ValueError("Email already registered.")
            pw_hash = hash_password(password)
            cur.execute(
                "INSERT INTO users (username, email, password_hash) VALUES (%s, %s, %s)",
                (username, email, pw_hash),
            )
            conn.commit()
            return {"user_id": cur.lastrowid, "username": username}


def login_user(username_or_email: str, password: str) -> dict:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, username, email, password_hash FROM users"
                " WHERE username = %s OR email = %s",
                (username_or_email, username_or_email),
            )
            user = cur.fetchone()
    if not user or not verify_password(password, user["password_hash"]):
        raise ValueError("Invalid username/email or password.")
    return {"user_id": user["id"], "username": user["username"], "email": user["email"]}


def create_path_record(user_id: int, goal: str, level: str) -> int:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO learning_paths (user_id, skill_goal, current_level, status)"
                " VALUES (%s, %s, %s, 'generating')",
                (user_id, goal, level),
            )
            conn.commit()
            return cur.lastrowid


def save_milestones(path_id: int, milestones: list, model: str, tokens: int):
    with get_connection() as conn:
        with conn.cursor() as cur:
            for i, m in enumerate(milestones, start=1):
                cur.execute(
                    "INSERT INTO milestones"
                    " (path_id, milestone_order, title, description,"
                    "  duration_weeks, skills_covered, resources)"
                    " VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    (
                        path_id, i,
                        m["title"], m["description"],
                        m.get("duration_weeks", 1),
                        json.dumps(m.get("skills_covered", [])),
                        json.dumps(m.get("resources", [])),
                    ),
                )
            cur.execute(
                "UPDATE learning_paths"
                " SET status='completed', llm_model=%s, tokens_used=%s WHERE id=%s",
                (model, tokens, path_id),
            )
        conn.commit()


def mark_path_failed(path_id: int, error: str):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE learning_paths SET status='failed', error_message=%s WHERE id=%s",
                (error[:1000], path_id),
            )
        conn.commit()


def get_path_with_milestones(path_id: int):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT skill_goal, current_level, status, created_at"
                " FROM learning_paths WHERE id=%s",
                (path_id,),
            )
            path = cur.fetchone()
            if not path:
                return None
            cur.execute(
                "SELECT milestone_order, title, description,"
                "       duration_weeks, skills_covered, resources"
                " FROM milestones WHERE path_id=%s ORDER BY milestone_order",
                (path_id,),
            )
            rows = cur.fetchall()
            for r in rows:
                if isinstance(r["skills_covered"], str):
                    r["skills_covered"] = json.loads(r["skills_covered"])
                if isinstance(r["resources"], str):
                    r["resources"] = json.loads(r["resources"])
            if path.get("created_at") and hasattr(path["created_at"], "isoformat"):
                path["created_at"] = path["created_at"].isoformat()
            path["milestones"] = rows
            return path


# ════════════════════════════════════════════════════════════════════════════
# SECTION 2: DATASET FUNCTIONS (FAISS + keyword search)
# ════════════════════════════════════════════════════════════════════════════

DATASET_PATH = Path(__file__).parent / "kaggle_courses.csv"
_embedding_model = None
_faiss_index = None
_course_embeddings = None
_course_data = None
FAISS_INDEX_PATH = Path(__file__).parent / "faiss_index.bin"
COURSE_DATA_PATH = Path(__file__).parent / "course_data.pkl"
EMBEDDINGS_PATH = Path(__file__).parent / "course_embeddings.npy"


def _get_embedding_model():
    global _embedding_model
    if _embedding_model is None and FAISS_AVAILABLE:
        _embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
    return _embedding_model


def _initialize_faiss():
    global _faiss_index, _course_embeddings, _course_data
    if not FAISS_AVAILABLE:
        return
    if _faiss_index is not None:
        return
    if FAISS_INDEX_PATH.exists() and COURSE_DATA_PATH.exists() and EMBEDDINGS_PATH.exists():
        try:
            print("🔄 Loading FAISS index from disk...")
            _faiss_index = faiss.read_index(str(FAISS_INDEX_PATH))
            with open(COURSE_DATA_PATH, 'rb') as f:
                _course_data = pickle.load(f)
            _course_embeddings = np.load(EMBEDDINGS_PATH)
            print(f"✅ Loaded FAISS index with {len(_course_data)} courses from disk")
            return
        except Exception as e:
            print(f"⚠️  Failed to load FAISS index from disk: {e}. Regenerating...")
    print("🔄 Generating FAISS index (this may take 30-60 seconds)...")
    courses = load_courses()
    if not courses:
        return
    model = _get_embedding_model()
    if model is None:
        return
    course_texts = []
    for course in courses:
        text = " ".join([
            course.get("title", ""),
            course.get("category", ""),
            course.get("subcategory", ""),
            course.get("description", ""),
            course.get("platform", ""),
        ])
        course_texts.append(text)
    _course_embeddings = model.encode(course_texts, convert_to_numpy=True, normalize_embeddings=True)
    _course_data = courses
    dimension = _course_embeddings.shape[1]
    _faiss_index = faiss.IndexFlatIP(dimension)
    _faiss_index.add(_course_embeddings.astype('float32'))
    try:
        faiss.write_index(_faiss_index, str(FAISS_INDEX_PATH))
        with open(COURSE_DATA_PATH, 'wb') as f:
            pickle.dump(_course_data, f)
        np.save(EMBEDDINGS_PATH, _course_embeddings)
        print(f"✅ Saved FAISS index with {len(_course_data)} courses to disk")
    except Exception as e:
        print(f"⚠️  Failed to save FAISS index to disk: {e}")


@lru_cache(maxsize=1)
def load_courses() -> list:
    if not DATASET_PATH.exists():
        return []
    courses = []
    with open(DATASET_PATH, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                row["rating"] = float(row.get("rating", 0) or 0)
            except ValueError:
                row["rating"] = 0.0
            try:
                row["num_reviews"] = int(row.get("num_reviews", 0) or 0)
            except ValueError:
                row["num_reviews"] = 0
            row["is_free"] = str(row.get("is_free", "false")).lower() == "true"
            courses.append(row)
    return courses


_STOP_WORDS = {
    "learn", "learning", "introduction", "intro", "complete",
    "guide", "course", "tutorial", "beginner", "advanced", "the",
    "for", "to", "a", "an", "and", "of", "in", "with",
}


def _tokenise(text: str) -> set:
    tokens = re.findall(r"[a-z0-9]+", text.lower())
    return {t for t in tokens if t not in _STOP_WORDS and len(t) > 1}


def _score(course: dict, query_tokens: set) -> float:
    searchable = " ".join([
        course.get("title", ""),
        course.get("category", ""),
        course.get("subcategory", ""),
        course.get("description", ""),
    ])
    course_tokens = _tokenise(searchable)
    overlap = len(query_tokens & course_tokens)
    if overlap == 0:
        return 0.0
    rating_boost = course["rating"] / 5.0
    popularity_boost = min(course["num_reviews"] / 500_000, 1.0) * 0.2
    return overlap + rating_boost + popularity_boost


def search_courses(query: str, level: str = None, top_k: int = 5) -> list:
    if not FAISS_AVAILABLE:
        return search_courses_keyword(query, level, top_k)
    try:
        _initialize_faiss()
        if _faiss_index is None or _course_data is None:
            return search_courses_keyword(query, level, top_k)
        model = _get_embedding_model()
        query_embedding = model.encode([query], convert_to_numpy=True, normalize_embeddings=True)
        query_embedding = query_embedding.astype('float32')
        scores, indices = _faiss_index.search(query_embedding, min(top_k * 2, len(_course_data)))
        results = []
        level_map = {
            "complete_beginner": "Beginner",
            "some_experience":   "Beginner",
            "intermediate":      "Intermediate",
            "advanced":          "Advanced",
        }
        target_level = level_map.get(level) if level else None
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(_course_data):
                continue
            course = _course_data[idx]
            level_boost = 1.0
            if target_level and course.get("level") != target_level:
                level_boost = 0.7
            rating_boost = course["rating"] / 5.0
            final_score = score * level_boost * (0.8 + rating_boost * 0.2)
            results.append((final_score, course))
        results.sort(key=lambda x: x[0], reverse=True)
        return [
            {
                "title":    c["title"],
                "platform": c["platform"],
                "url":      c["url"],
                "level":    c["level"],
                "rating":   c["rating"],
                "is_free":  c["is_free"],
            }
            for _, c in results[:top_k]
        ]
    except Exception as e:
        print(f"FAISS search failed: {e}, falling back to keyword search")
        return search_courses_keyword(query, level, top_k)


def search_courses_keyword(query: str, level: str = None, top_k: int = 5) -> list:
    courses = load_courses()
    if not courses:
        return []
    query_tokens = _tokenise(query)
    if not query_tokens:
        return []
    level_map = {
        "complete_beginner": "Beginner",
        "some_experience":   "Beginner",
        "intermediate":      "Intermediate",
        "advanced":          "Advanced",
    }
    target_level = level_map.get(level) if level else None
    scored = []
    for course in courses:
        s = _score(course, query_tokens)
        if s <= 0:
            continue
        if target_level and course.get("level") != target_level:
            s *= 0.6
        scored.append((s, course))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [
        {
            "title":    c["title"],
            "platform": c["platform"],
            "url":      c["url"],
            "level":    c["level"],
            "rating":   c["rating"],
            "is_free":  c["is_free"],
        }
        for _, c in scored[:top_k]
    ]


def build_dataset_context(skill_goal: str, current_level: str, top_k: int = 8) -> str:
    courses = search_courses(skill_goal, level=current_level, top_k=top_k)
    if not courses:
        return ""
    lines = ["REAL COURSES FROM KAGGLE DATASET (use these as resources where relevant):"]
    for c in courses:
        free_tag = " [FREE]" if c["is_free"] else ""
        lines.append(
            f"- {c['title']} | {c['platform']} | {c['level']} | "
            f"Rating: {c['rating']}{free_tag} | {c['url']}"
        )
    return "\n".join(lines)


# ════════════════════════════════════════════════════════════════════════════
# SECTION 3: LLM HELPERS
# ════════════════════════════════════════════════════════════════════════════

groq_key = os.getenv("GROQ_API_KEY")
if not groq_key:
    raise ValueError("GROQ_API_KEY not found in .env file. Please add it.")

LEVEL_CONTEXT = {
    "complete_beginner": "has zero prior experience and needs to start from absolute basics",
    "some_experience":   "has dabbled but lacks solid fundamentals",
    "intermediate":      "understands the basics and wants to go deeper",
    "advanced":          "is already proficient and wants expert-level mastery",
}

SYSTEM_PROMPT_TEMPLATE = """\
You are an expert learning path designer.
Given a skill goal and current level, generate a structured, actionable roadmap.

{dataset_context}

RESPOND ONLY WITH VALID JSON — no markdown, no backticks, no explanation.

Required format:
{{
  "milestones": [
    {{
      "title": "string (short, max 80 chars)",
      "description": "string (2-3 sentences, practical and specific)",
      "duration_weeks": 2,
      "skills_covered": ["skill1", "skill2", "skill3"],
      "resources": [
        {{
          "title": "Resource name",
          "url": "https://real-url.com",
          "type": "video | article | course | book"
        }}
      ]
    }}
  ]
}}

Rules:
- Generate exactly 6 milestones in logical progression
- Each milestone must build on the previous one
- Where possible, use resources from the REAL COURSES list above
- You may supplement with additional high-quality free resources if needed
- Tailor difficulty to the stated current level
- Return ONLY the JSON object, nothing else
"""


def _call_groq(system_prompt: str, user_message: str, max_tokens: int = 2048, temperature: float = 0.7) -> dict:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {groq_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "llama-3.1-8b-instant",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": user_message},
        ],
        "max_tokens": max_tokens,
        "temperature": temperature,
    }
    with httpx.Client(timeout=60.0) as http:
        response = http.post(url, headers=headers, json=payload)
    if response.status_code != 200:
        raise ValueError(f"Groq API error {response.status_code}: {response.text}")
    return response.json()


def _extract_json(raw: str) -> dict:
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1].rsplit("```", 1)[0].strip()
    if "{" in raw:
        raw = raw[raw.index("{"):]
    try:
        return json.loads(raw)
    except json.JSONDecodeError as e:
        raise ValueError(f"LLM returned invalid JSON: {e}") from e


def generate_roadmap(skill_goal: str, current_level: str) -> dict:
    level_desc = LEVEL_CONTEXT.get(current_level, "has some experience")
    dataset_context = build_dataset_context(skill_goal, current_level, top_k=8)
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        dataset_context=dataset_context if dataset_context else
        "No pre-curated courses found — use well-known public resources."
    )
    result = _call_groq(
        system_prompt,
        f"Skill Goal: {skill_goal}\nCurrent Level: The learner {level_desc}.\nGenerate the complete learning path now. Return only JSON.",
    )
    raw = result["choices"][0]["message"]["content"].strip()
    data = _extract_json(raw)
    if "milestones" not in data or not isinstance(data["milestones"], list):
        raise ValueError("LLM response missing milestones array")
    usage = result.get("usage", {})
    return {
        "milestones":  data["milestones"],
        "model":       result.get("model", "llama-3.3-70b-versatile"),
        "tokens_used": usage.get("prompt_tokens", 0) + usage.get("completion_tokens", 0),
    }


# ════════════════════════════════════════════════════════════════════════════
# SECTION 4: SKILL GAP ANALYSIS
# ════════════════════════════════════════════════════════════════════════════

def analyze_skill_gap(current_skills: list, target_role: str, target_level: str) -> dict:
    system_prompt = """\
You are a career skills analyst. Given a learner's current skills and their target role,
produce a detailed skill gap analysis.

RESPOND ONLY WITH VALID JSON — no markdown, no backticks.

Required format:
{
  "target_role": "string",
  "overall_readiness_percent": 45,
  "summary": "2-3 sentence overview",
  "skill_gaps": [
    {
      "skill": "Skill name",
      "importance": "critical|high|medium|low",
      "current_level": "none|basic|intermediate|advanced",
      "required_level": "basic|intermediate|advanced|expert",
      "gap_score": 3,
      "recommended_resources": [
        {"title": "Resource", "url": "https://...", "type": "course|video|article|book"}
      ]
    }
  ],
  "strengths": ["skill1", "skill2"],
  "quick_wins": ["skill that can be learned fast"],
  "estimated_weeks_to_ready": 16
}

Rules:
- gap_score is 1 (small gap) to 5 (huge gap)
- List at least 5 skill gaps
- Return ONLY the JSON
"""
    user_message = f"""
Current skills: {json.dumps(current_skills)}
Target role: {target_role}
Desired level: {target_level}

Perform the skill gap analysis and return only JSON.
"""
    result = _call_groq(system_prompt, user_message, max_tokens=2048, temperature=0.5)
    raw = result["choices"][0]["message"]["content"].strip()
    return _extract_json(raw)


# ════════════════════════════════════════════════════════════════════════════
# SECTION 5: AI DOUBT SOLVER
# ════════════════════════════════════════════════════════════════════════════

def solve_doubt(question: str, context_skill: str, context_level: str, conversation_history: list) -> dict:
    level_label = LEVEL_CONTEXT.get(context_level, context_level)

    answer_system = f"""\
You are an expert tutor helping a learner who is studying "{context_skill}".
The learner {level_label}.
Answer their question clearly and practically.
Use markdown: **bold**, `inline code`, and ```language ... ``` code blocks where helpful.
Keep the answer focused and under 400 words unless a longer explanation is truly needed.
Do NOT wrap your response in JSON. Just answer naturally in markdown.
"""
    messages = [{"role": "system", "content": answer_system}]
    for msg in conversation_history[-8:]:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": question})

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {groq_key}", "Content-Type": "application/json"}

    with httpx.Client(timeout=60.0) as http:
        r1 = http.post(url, headers=headers, json={
            "model": "llama-3.1-8b-instant",
            "messages": messages,
            "max_tokens": 1024,
            "temperature": 0.5,
        })
    if r1.status_code != 200:
        raise ValueError(f"Groq API error {r1.status_code}: {r1.text}")
    answer_text = r1.json()["choices"][0]["message"]["content"].strip()

    meta_system = """\
You are a helpful assistant. Given a question and its answer, return a small JSON object.
RESPOND ONLY WITH VALID JSON — no markdown, no backticks, no explanation.
Format:
{"key_concepts": ["concept1", "concept2", "concept3"], "follow_up_questions": ["q1?", "q2?", "q3?"]}
Keep key_concepts to 3 items max and follow_up_questions to 3 items max. Short strings only.
"""
    with httpx.Client(timeout=30.0) as http:
        r2 = http.post(url, headers=headers, json={
           "model": "llama-3.1-8b-instant",
            "messages": [
                {"role": "system", "content": meta_system},
                {"role": "user", "content": f"Question: {question}\n\nAnswer summary: {answer_text[:300]}"},
            ],
            "max_tokens": 256,
            "temperature": 0.3,
        })

    key_concepts = []
    follow_up_questions = []
    if r2.status_code == 200:
        try:
            meta_raw = r2.json()["choices"][0]["message"]["content"].strip()
            meta = _extract_json(meta_raw)
            key_concepts = meta.get("key_concepts", [])
            follow_up_questions = meta.get("follow_up_questions", [])
        except Exception:
            pass

    return {
        "answer": answer_text,
        "key_concepts": key_concepts,
        "follow_up_questions": follow_up_questions,
        "resources": [],
    }


# ════════════════════════════════════════════════════════════════════════════
# SECTION 6: PROJECT RECOMMENDATION
# ════════════════════════════════════════════════════════════════════════════

def recommend_projects(skill_goal: str, current_level: str, completed_skills: list,
                        interests: str = "", project_type: str = "all") -> dict:
    system_prompt = """\
You are a project mentor who suggests practical, portfolio-worthy projects for learners.
Projects should be achievable, engaging, and relevant to their skill goal.

RESPOND ONLY WITH VALID JSON — no markdown, no backticks, no explanation.

Required format:
{
  "projects": [
    {
      "title": "Project name",
      "description": "2-3 sentence description",
      "difficulty": "beginner|intermediate|advanced",
      "type": "mini|medium|large",
      "estimated_hours": 10,
      "skills_practiced": ["skill1", "skill2"],
      "why_this_project": "Why this is great for the learner",
      "steps": ["Step 1", "Step 2", "Step 3"],
      "stretch_goals": ["Optional enhancement 1"],
      "tech_stack": ["tech1", "tech2"],
      "github_template_url": "https://github.com/... or null"
    }
  ],
  "learning_tip": "General tip for building projects effectively"
}

Rules:
- Suggest 4-6 projects of varying complexity
- Match difficulty to the learner's current level
- Projects should be portfolio-worthy and industry-relevant
- Return ONLY the JSON
"""
    user_message = f"""
Skill goal: {skill_goal}
Current level: {current_level}
Skills already learned: {json.dumps(completed_skills)}
Interests/preferences: {interests or "general"}
Project type filter: {project_type}

Suggest practical projects. Return only JSON.
"""
    result = _call_groq(system_prompt, user_message, max_tokens=2048, temperature=0.7)
    raw = result["choices"][0]["message"]["content"].strip()
    data = _extract_json(raw)
    if "projects" not in data:
        raise ValueError("LLM response missing projects array")
    return data


# ════════════════════════════════════════════════════════════════════════════
# SECTION 7: QUIZ GENERATION
# ════════════════════════════════════════════════════════════════════════════

def generate_quiz(milestone_title: str, milestone_description: str,
                  skills_covered: list, skill_goal: str, current_level: str) -> dict:
    system_prompt = """\
You are a quiz designer for an online learning platform.
Generate exactly 5 multiple-choice questions to test a learner's understanding of a milestone.

RESPOND ONLY WITH VALID JSON — no markdown, no backticks, no explanation.

Required format:
{
  "questions": [
    {
      "id": 1,
      "question": "Clear, specific question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation": "Brief explanation of why the correct answer is right"
    }
  ]
}

Rules:
- Exactly 5 questions, ids 1–5
- Each question has exactly 4 options
- correct_index is 0-based (0=A, 1=B, 2=C, 3=D)
- Questions must test real conceptual understanding, not trivia
- Mix difficulty: 2 easy, 2 medium, 1 hard
- explanation should be 1–2 sentences
- Return ONLY the JSON
"""
    user_message = f"""
Skill Goal: {skill_goal}
Learner Level: {current_level}
Milestone: {milestone_title}
Description: {milestone_description}
Skills covered: {', '.join(skills_covered)}

Generate 5 multiple-choice questions. Return only JSON.
"""
    result = _call_groq(system_prompt, user_message, max_tokens=1500, temperature=0.5)
    raw = result["choices"][0]["message"]["content"].strip()
    data = _extract_json(raw)
    if "questions" not in data or len(data["questions"]) == 0:
        raise ValueError("LLM returned no questions")
    return data


# ════════════════════════════════════════════════════════════════════════════
# SECTION 8: AUTH HELPERS
# ════════════════════════════════════════════════════════════════════════════

def get_current_user():
    user_id  = request.headers.get("X-User-Id")
    username = request.headers.get("X-Username")
    if user_id and username:
        return {"user_id": int(user_id), "username": username}
    return None


def login_required(fn):
    from functools import wraps
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not get_current_user():
            return jsonify({"error": "Login required"}), 401
        return fn(*args, **kwargs)
    return wrapper


# ════════════════════════════════════════════════════════════════════════════
# SECTION 9: FLASK ROUTES
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "version": "3.0.0",
        "features": ["skill_gap", "doubt_solver", "projects", "quiz"],
        "kaggle_dataset": {"total_courses": len(load_courses())},
    })


# ── Auth ──────────────────────────────────────────────────────────────────

@app.route("/api/auth/register", methods=["POST"])
def register():
    body     = request.get_json(silent=True) or {}
    username = (body.get("username") or "").strip()
    email    = (body.get("email") or "").strip().lower()
    password = (body.get("password") or "").strip()
    if not username or len(username) < 3:
        return jsonify({"error": "Username must be at least 3 characters."}), 422
    if not email or "@" not in email:
        return jsonify({"error": "Valid email is required."}), 422
    if not password or len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 422
    try:
        user = register_user(username, email, password)
        return jsonify({"message": "Account created!", "username": user["username"], "user_id": user["user_id"]}), 201
    except ValueError as e:
        return jsonify({"error": str(e)}), 409


@app.route("/api/auth/login", methods=["POST"])
def login():
    body     = request.get_json(silent=True) or {}
    identity = (body.get("username") or "").strip()
    password = (body.get("password") or "").strip()
    if not identity or not password:
        return jsonify({"error": "Username/email and password are required."}), 422
    try:
        user = login_user(identity, password)
        return jsonify({"message": "Logged in!", "username": user["username"], "user_id": user["user_id"]})
    except ValueError as e:
        return jsonify({"error": str(e)}), 401


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    return jsonify({"message": "Logged out."})


@app.route("/api/auth/me", methods=["GET"])
def me():
    user = get_current_user()
    if not user:
        return jsonify({"logged_in": False}), 200
    return jsonify({"logged_in": True, "username": user["username"], "user_id": user["user_id"]})


# ── Learning Paths ────────────────────────────────────────────────────────

@app.route("/api/generate", methods=["POST"])
@login_required
def generate():
    body          = request.get_json(silent=True)
    skill_goal    = (body.get("skill_goal") or "").strip()
    current_level = (body.get("current_level") or "").strip()
    if not skill_goal:
        return jsonify({"error": "skill_goal is required"}), 422
    if len(skill_goal) > 500:
        return jsonify({"error": "skill_goal must be 500 characters or fewer"}), 422
    if current_level not in VALID_LEVELS:
        return jsonify({"error": f"current_level must be one of: {', '.join(sorted(VALID_LEVELS))}"}), 422
    user_id = get_current_user()["user_id"]
    path_id = create_path_record(user_id, skill_goal, current_level)
    try:
        result = generate_roadmap(skill_goal, current_level)
    except Exception as e:
        mark_path_failed(path_id, str(e))
        return jsonify({"error": str(e)}), 502
    save_milestones(path_id=path_id, milestones=result["milestones"], model=result["model"], tokens=result["tokens_used"])
    kaggle_courses = search_courses(skill_goal, level=current_level, top_k=6)
    return jsonify({
        "path_id":        path_id,
        "milestones":     result["milestones"],
        "kaggle_courses": kaggle_courses,
        "meta": {"model": result["model"], "tokens_used": result["tokens_used"]},
    }), 201


@app.route("/api/paths", methods=["GET"])
@login_required
def list_paths():
    user_id = get_current_user()["user_id"]
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, skill_goal, current_level, status, created_at"
                " FROM learning_paths WHERE user_id=%s ORDER BY created_at DESC LIMIT 20",
                (user_id,),
            )
            rows = cur.fetchall()
    for r in rows:
        if hasattr(r.get("created_at"), "isoformat"):
            r["created_at"] = r["created_at"].isoformat()
    return jsonify({"paths": rows})


@app.route("/api/paths/<int:path_id>", methods=["GET"])
@login_required
def get_path(path_id):
    path = get_path_with_milestones(path_id)
    if not path:
        return jsonify({"error": "Path not found"}), 404
    return jsonify({"path_id": path_id, **path})


@app.route("/api/paths/<int:path_id>", methods=["DELETE"])
@login_required
def delete_path(path_id):
    user_id = get_current_user()["user_id"]
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM learning_paths WHERE id=%s AND user_id=%s", (path_id, user_id))
            if not cur.fetchone():
                return jsonify({"error": "Path not found or access denied"}), 404
            cur.execute("DELETE FROM milestone_progress WHERE path_id=%s", (path_id,))
            cur.execute("DELETE FROM milestones WHERE path_id=%s", (path_id,))
            cur.execute("DELETE FROM learning_paths WHERE id=%s AND user_id=%s", (path_id, user_id))
        conn.commit()
    return jsonify({"message": "Path deleted."})


@app.route("/api/paths/<int:path_id>/repair_milestones", methods=["POST"])
@login_required
def repair_milestones(path_id):
    user = get_current_user()
    if not user:
        return jsonify({"error": "Login required"}), 401
    # Ensure the path belongs to the current user and check existing milestones
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, skill_goal, current_level FROM learning_paths WHERE id=%s",
                (path_id,),
            )
            row = cur.fetchone()
            if not row or row["user_id"] != user["user_id"]:
                return jsonify({"error": "Path not found or access denied"}), 404
            cur.execute("SELECT COUNT(*) AS c FROM milestones WHERE path_id=%s", (path_id,))
            count_row = cur.fetchone() or {"c": 0}
            existing = int(count_row.get("c", 0))
    if existing > 0:
        return jsonify({"message": "Path already has milestones", "milestones": existing}), 400
    # Re-generate the 6 milestones and save to this existing path
    try:
        result = generate_roadmap(row["skill_goal"], row["current_level"])
        save_milestones(path_id=path_id, milestones=result["milestones"], model=result["model"], tokens=result["tokens_used"])
        return jsonify({
            "repaired": True,
            "milestones_created": len(result["milestones"]),
            "path_id": path_id,
        }), 200
    except Exception as e:
        mark_path_failed(path_id, str(e))
        return jsonify({"error": str(e)}), 502


# ── Progress ──────────────────────────────────────────────────────────────

@app.route("/api/paths/<int:path_id>/progress", methods=["GET"])
@login_required
def get_progress(path_id):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT milestone_order, completed, completed_at FROM milestone_progress WHERE path_id=%s", (path_id,))
            rows = cur.fetchall()
            # Auto-repair: ensure all completed rows have a timestamp so the streak can group by day
            repair_needed = any(bool(r.get("completed")) and (not r.get("completed_at") or str(r.get("completed_at")).strip() == "") for r in rows)
            if repair_needed:
                cur.execute(
                    """
                    UPDATE milestone_progress
                       SET completed_at = NOW()
                     WHERE path_id = %s AND completed = 1 AND (completed_at IS NULL OR completed_at = '')
                    """,
                    (path_id,),
                )
                conn.commit()
                # Re-fetch with repaired timestamps
                cur.execute("SELECT milestone_order, completed, completed_at FROM milestone_progress WHERE path_id=%s", (path_id,))
                rows = cur.fetchall()
    for r in rows:
        r["completed"] = bool(r["completed"])
        # Compute completed_on (YYYY-MM-DD) to avoid TZ ambiguity
        co = None
        ts = r.get("completed_at")
        if ts:
            try:
                # If ts is a datetime
                if hasattr(ts, 'date'):
                    co = ts.date().isoformat()
                else:
                    # Parse MySQL DATETIME string
                    co = datetime.strptime(str(ts), '%Y-%m-%d %H:%M:%S').date().isoformat()
            except Exception:
                co = None
        r["completed_on"] = co
    return jsonify({"path_id": path_id, "progress": rows})


@app.route("/api/paths/<int:path_id>/progress", methods=["POST"])
@login_required
def update_progress(path_id):
  body            = request.get_json(silent=True) or {}
  milestone_order = body.get("milestone_order")
  if milestone_order is None:
    return jsonify({"error": "milestone_order is required"}), 422
  try:
    milestone_order = int(milestone_order)
  except (TypeError, ValueError):
    return jsonify({"error": "milestone_order must be an integer"}), 422
  completed       = bool(body.get("completed"))
  completed_at    = datetime.now().strftime('%Y-%m-%d %H:%M:%S') if completed else None
  with get_connection() as conn:
    with conn.cursor() as cur:
      cur.execute(
        """INSERT INTO milestone_progress (path_id, milestone_order, completed, completed_at)
           VALUES (%s, %s, %s, %s)
           ON DUPLICATE KEY UPDATE completed=%s, completed_at=%s""",
        (path_id, milestone_order, completed, completed_at, completed, completed_at),
      )
    conn.commit()
  return jsonify({"success": True})


@app.route("/api/paths/<int:path_id>/progress/date", methods=["POST"])
@login_required
def set_progress_date(path_id):
    body = request.get_json(silent=True) or {}
    milestone_order = body.get("milestone_order")
    date_str = (body.get("date") or "").strip()
    if milestone_order is None or not date_str:
        return jsonify({"error": "milestone_order and date (YYYY-MM-DD) are required"}), 422
    try:
        milestone_order = int(milestone_order)
    except (TypeError, ValueError):
        return jsonify({"error": "milestone_order must be an integer"}), 422
    try:
        target = datetime.strptime(date_str, '%Y-%m-%d')
        ts = target.strftime('%Y-%m-%d 12:00:00')
    except ValueError:
        return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 422

    user = get_current_user()
    with get_connection() as conn:
        with conn.cursor() as cur:
            # Path ownership
            cur.execute("SELECT user_id FROM learning_paths WHERE id=%s", (path_id,))
            row = cur.fetchone()
            if not row or row["user_id"] != user["user_id"]:
                return jsonify({"error": "Path not found or access denied"}), 404
            # Upsert progress row with the specific date
            cur.execute(
                """
                INSERT INTO milestone_progress (path_id, milestone_order, completed, completed_at)
                VALUES (%s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE completed=%s, completed_at=%s
                """,
                (path_id, milestone_order, True, ts, True, ts),
            )
        conn.commit()
    return jsonify({"success": True, "path_id": path_id, "milestone_order": milestone_order, "date": date_str}), 200


@app.route("/api/paths/<int:path_id>/backfill_completed_at", methods=["POST"])
@login_required
def backfill_completed_at(path_id):
    body = request.get_json(silent=True) or {}
    date_str = (body.get("date") or "").strip()
    if not date_str:
        return jsonify({"error": "date is required (YYYY-MM-DD)"}), 422
    try:
        target = datetime.strptime(date_str, '%Y-%m-%d')
        ts = target.strftime('%Y-%m-%d 12:00:00')
    except ValueError:
        return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 422

    user = get_current_user()
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM learning_paths WHERE id=%s", (path_id,))
            row = cur.fetchone()
            if not row or row["user_id"] != user["user_id"]:
                return jsonify({"error": "Path not found or access denied"}), 404
            cur.execute(
                """
                UPDATE milestone_progress
                   SET completed_at = %s
                 WHERE path_id = %s AND completed = 1 AND (completed_at IS NULL OR completed_at = '')
                """,
                (ts, path_id),
            )
            affected = cur.rowcount
        conn.commit()
    return jsonify({"backfilled": affected, "path_id": path_id, "date": date_str}), 200


# ── Quiz ──────────────────────────────────────────────────────────────────

@app.route("/api/paths/<int:path_id>/quiz/<int:milestone_order>", methods=["GET"])
@login_required
def get_milestone_quiz(path_id, milestone_order):
    path = get_path_with_milestones(path_id)
    if not path:
        return jsonify({"error": "Path not found"}), 404
    milestone = next(
        (m for m in path["milestones"] if m["milestone_order"] == milestone_order),
        None
    )
    if not milestone:
        return jsonify({"error": "Milestone not found"}), 404
    try:
        quiz = generate_quiz(
            milestone_title=milestone["title"],
            milestone_description=milestone["description"],
            skills_covered=milestone.get("skills_covered") or [],
            skill_goal=path["skill_goal"],
            current_level=path["current_level"],
        )
        quiz["milestone_title"] = milestone["title"]
        quiz["milestone_order"] = milestone_order
        return jsonify(quiz), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 502


# ── Courses search ────────────────────────────────────────────────────────

@app.route("/api/courses/search", methods=["GET"])
def courses_search():
    q     = (request.args.get("q") or "").strip()
    level = request.args.get("level", "").strip() or None
    try:
        limit = max(1, min(int(request.args.get("limit", 10)), 50))
    except ValueError:
        limit = 10
    if not q:
        return jsonify({"error": "q is required"}), 422
    results = search_courses(q, level=level, top_k=limit)
    return jsonify({"query": q, "results": results, "count": len(results)})


# ── Skill Gap Analysis ────────────────────────────────────────────────────

@app.route("/api/skill-gap", methods=["POST"])
@login_required
def skill_gap_analysis():
    body           = request.get_json(silent=True) or {}
    current_skills = body.get("current_skills", [])
    target_role    = (body.get("target_role") or "").strip()
    target_level   = (body.get("target_level") or "intermediate").strip()
    if not target_role:
        return jsonify({"error": "target_role is required"}), 422
    if not isinstance(current_skills, list):
        return jsonify({"error": "current_skills must be a list"}), 422
    try:
        result = analyze_skill_gap(current_skills, target_role, target_level)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 502


# ── Doubt Solver ──────────────────────────────────────────────────────────

@app.route("/api/doubt-solver", methods=["POST"])
@login_required
def doubt_solver():
    body          = request.get_json(silent=True) or {}
    question      = (body.get("question") or "").strip()
    context_skill = (body.get("context_skill") or "programming").strip()
    context_level = (body.get("context_level") or "intermediate").strip()
    history       = body.get("conversation_history", [])
    if not question:
        return jsonify({"error": "question is required"}), 422
    try:
        result = solve_doubt(question, context_skill, context_level, history)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 502


# ── Project Recommendations ───────────────────────────────────────────────

@app.route("/api/projects", methods=["POST"])
@login_required
def project_recommendations():
    body             = request.get_json(silent=True) or {}
    skill_goal       = (body.get("skill_goal") or "").strip()
    current_level    = (body.get("current_level") or "intermediate").strip()
    completed_skills = body.get("completed_skills", [])
    interests        = (body.get("interests") or "").strip()
    project_type     = (body.get("project_type") or "all").strip()
    if not skill_goal:
        return jsonify({"error": "skill_goal is required"}), 422
    try:
        result = recommend_projects(skill_goal, current_level, completed_skills, interests, project_type)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 502


# ════════════════════════════════════════════════════════════════════════════
# ENTRYPOINT
# ════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    port  = int(os.getenv("FLASK_PORT", 5000))
    debug = os.getenv("FLASK_ENV", "development") == "development"

    if FAISS_AVAILABLE:
        try:
            print("🔄  Initializing FAISS vector database...")
            _initialize_faiss()
            print("✅ FAISS initialized successfully\n")
        except Exception as e:
            print(f"⚠️  Warning: Failed to initialize FAISS: {e}")
            print("   Using keyword search fallback\n")

    print(f"🚀  Learning Path API v3.0 running at http://localhost:{port}")
    print("    POST /api/skill-gap      — Skill Gap Analysis")
    print("    POST /api/doubt-solver   — AI Doubt Solver")
    print("    POST /api/projects       — Project Recommendations\n")
    app.run(debug=debug, port=port)
