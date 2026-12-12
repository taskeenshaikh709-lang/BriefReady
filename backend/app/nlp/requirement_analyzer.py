"""
BriefReady Core NLP Requirement Analysis Engine.

Processes raw client requests using spaCy, regular expressions, and
project-type-specific rule checklists without requiring any paid external AI API.
"""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any

from app.ml.pipeline import predict_sentence_batch

_DEFAULT_ML_DIR = Path(__file__).resolve().parent.parent / "ml" / "artifacts"

# Load spaCy English model if available; fall back gracefully to regex/rule
# sentence segmentation when spaCy is not installed in the runtime.
try:
    import spacy

    try:
        _NLP = spacy.load("en_core_web_sm")
    except OSError:
        _NLP = spacy.blank("en")
        if "sentencizer" not in _NLP.pipe_names:
            _NLP.add_pipe("sentencizer")
except ImportError:
    spacy = None
    _NLP = None


VAGUE_TERM_RULES: list[dict[str, str]] = [
    {
        "pattern": r"\bmodern\b",
        "term": "modern",
        "reason": "Subjective aesthetic term; clients interpret 'modern' differently (minimalist, dark mode, editorial, glassmorphism, etc.).",
        "question": "Could you share 2–3 reference websites or describe the specific visual style you consider 'modern'?",
    },
    {
        "pattern": r"\battractive\b|\bappealing\b|\beye[- ]catching\b|\bbeautiful\b|\bnice[- ]looking\b",
        "term": "attractive / appealing",
        "reason": "Subjective visual expectation without brand colors, typography, or layout references.",
        "question": "Do you have existing brand guidelines, color palettes, or design examples that define the look you want?",
    },
    {
        "pattern": r"\buser[- ]friendly\b|\beasy to use\b|\bintuitive\b|\bsimple to use\b",
        "term": "user-friendly / intuitive",
        "reason": "Usability goal without defining target user personas, accessibility needs, or key user flows.",
        "question": "Who are the primary users (technical level, age group, devices), and which workflows must be effortless for them?",
    },
    {
        "pattern": r"\b(?:very\s+)?fast\b|\bspeedy\b|\bhigh[- ]performance\b",
        "term": "fast / high-performance",
        "reason": "Performance expectation without measurable targets (page load time, concurrent users, or API latency).",
        "question": "What performance targets or expected concurrent user volumes should we design for?",
    },
    {
        "pattern": r"\b(?:very\s+)?secure\b|\bsafe\b|\bprotected\b",
        "term": "secure",
        "reason": "Security expectation without specifying authentication, compliance standards, or data protection rules.",
        "question": "Are there specific security requirements (e.g., 2FA, role-based access, GDPR/PCI-DSS, data encryption) needed?",
    },
    {
        "pattern": r"\baffordable\b|\bcheap\b|\bbudget[- ]friendly\b|\blow[- ]cost\b|\breasonable price\b",
        "term": "affordable / budget-friendly",
        "reason": "Budget expectation is qualitative rather than a concrete range or ceiling.",
        "question": "What is your approximate budget range for this project so we can prioritize scope accordingly?",
    },
    {
        "pattern": r"\bprofessional\b|\bclean\b|\bpolished\b",
        "term": "professional / clean",
        "reason": "Broad quality descriptor that does not specify layout density, tone, or functional scope.",
        "question": "What tone and layout style (e.g., corporate, minimalist, content-heavy) best fits your brand?",
    },
    {
        "pattern": r"\bquickly\b|\basap\b|\bsoon\b|\bimmediately\b|\burgent(?:ly)?\b|\bearliest\b",
        "term": "quickly / ASAP",
        "reason": "Timeline expectation lacks a concrete target launch date or milestone schedule.",
        "question": "What is your target launch date or deadline for the first usable release?",
    },
    {
        "pattern": r"\bscalable\b|\brobust\b|\bfuture[- ]proof\b",
        "term": "scalable / robust",
        "reason": "Architecture expectation without projected user growth, traffic spikes, or data volume.",
        "question": "What initial and 12-month user/traffic volumes do you anticipate?",
    },
    {
        "pattern": r"\bseamless\b|\bsmooth\b",
        "term": "seamless / smooth",
        "reason": "Qualitative experience goal without specifying which integrations or transitions must be automated.",
        "question": "Which specific user journeys or third-party integrations need to work seamlessly together?",
    },
    {
        "pattern": r"\betc\.?\b|\band more\b|\bsimilar features\b|\blike (?:amazon|uber|zomato|swiggy|flipkart|netflix|airbnb)\b",
        "term": "open-ended scope ('etc.' / 'like ...')",
        "reason": "Open-ended comparison or trailing phrase leaves exact feature boundaries undefined.",
        "question": "Could you list the exact must-have features for Phase 1 instead of open-ended comparisons?",
    },
]


# Confirmed requirement extraction rules: each rule checks explicit, concrete indicators
CONFIRMED_PATTERNS: list[dict[str, Any]] = [
    {
        "category": "Timeline",
        "title": "Explicit project timeline or deadline",
        "regex": r"\b(?:within|in|by|before|deadline(?:\s+is)?|timeline(?:\s+is)?)\s+(?:\d+\s+(?:days?|weeks?|months?|years?)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d{0,4}|q[1-4]\s*\d{4})\b|\b\d+\s+(?:days?|weeks?|months?)\s+(?:timeline|deadline|delivery|launch)\b",
        "explanation": "The client specified a concrete timeframe or target deadline.",
    },
    {
        "category": "Budget",
        "title": "Explicit budget figure or range",
        "regex": r"(?:\$|₹|€|£|usd|inr|eur)\s*\d[\d,]*(?:\s*[-–to]+\s*(?:\$|₹|€|£)?\d[\d,]*)?(?:\s*[kKmM])?|\bbudget\s+(?:is|of|around|under|up to)\s+(?:\$|₹|€|£)?\d[\d,]*(?:\s*[kKmM])?",
        "explanation": "The client provided a concrete budget figure or range.",
    },
    {
        "category": "Platform",
        "title": "Target platform or device specified",
        "regex": r"\b(?:web\s*app(?:lication)?|website|mobile\s*app(?:lication)?|ios\s+and\s+android|android\s+and\s+ios|ios|android|desktop\s+app|cross[- ]platform|react|next\.?js|flutter|wordpress|shopify)\b",
        "explanation": "The client explicitly stated the target platform or technology stack.",
    },
    {
        "category": "Integration",
        "title": "Payment gateway or third-party integration specified",
        "regex": r"\b(?:stripe|razorpay|paypal|paytm|upi|google\s+maps|mapbox|twilio|sendgrid|whatsapp|oauth|google\s+login|firebase|aws|s3|rest\s+api|webhook|sso|ldap)\b",
        "explanation": "The client named a specific third-party service, payment provider, or integration.",
    },
    {
        "category": "User",
        "title": "Explicit user roles or access levels",
        "regex": r"\b(?:admin|administrator|student|teacher|faculty|instructor|customer|vendor|merchant|seller|buyer|rider|driver|delivery\s+partner|parent|guardian|manager|staff)\s+(?:portal|dashboard|panel|login|account|role|app|interface|access)\b|\brole[- ]based\s+access\b|\bmulti[- ]role\b",
        "explanation": "The client explicitly identified distinct user roles or role-specific portals.",
    },
    {
        "category": "Functional",
        "title": "Authentication and user accounts",
        "regex": r"\b(?:sign\s*up|signup|log\s*in|login|registration|register|otp\s+verification|two[- ]factor|2fa|password\s+reset|user\s+authentication)\b",
        "explanation": "The client explicitly requested user authentication or account registration flows.",
    },
    {
        "category": "Functional",
        "title": "Search, filtering, and catalog browsing",
        "regex": r"\b(?:search\s+and\s+filter|filter\s+by|search\s+bar|product\s+catalog|menu\s+browsing|category\s+filter|sorting)\b",
        "explanation": "The client explicitly requested search, filtering, or structured browsing capabilities.",
    },
    {
        "category": "Functional",
        "title": "Shopping cart, checkout, or order management",
        "regex": r"\b(?:shopping\s+cart|add\s+to\s+cart|checkout\s+flow|order\s+tracking|order\s+history|invoice\s+generation|refund|wishlist)\b",
        "explanation": "The client explicitly requested e-commerce cart, checkout, or order management functionality.",
    },
    {
        "category": "Functional",
        "title": "Notifications and alerts",
        "regex": r"\b(?:email\s+notifications?|sms\s+alerts?|push\s+notifications?|whatsapp\s+notifications?|real[- ]time\s+alerts?)\b",
        "explanation": "The client specified the notification channel or alert mechanism.",
    },
    {
        "category": "Functional",
        "title": "Reporting, analytics, or export",
        "regex": r"\b(?:pdf\s+export|csv\s+export|excel\s+export|analytics\s+dashboard|attendance\s+report|grade\s+report|sales\s+report|download\s+receipts?)\b",
        "explanation": "The client explicitly requested reporting, analytics, or document export features.",
    },
    {
        "category": "Functional",
        "title": "Academic / institutional management modules",
        "regex": r"\b(?:attendance\s+tracking|timetable|exam\s+results?|gradebook|marks\s+entry|fee\s+payment|fee\s+management|library\s+management|hostel\s+management|course\s+enrollment)\b",
        "explanation": "The client explicitly named specific academic or institutional modules.",
    },
    {
        "category": "Functional",
        "title": "Delivery, booking, or real-time tracking",
        "regex": r"\b(?:live\s+gps\s+tracking|real[- ]time\s+tracking|delivery\s+tracking|table\s+booking|restaurant\s+listing|cart\s+and\s+checkout|promo\s+codes?|coupon\s+codes?)\b",
        "explanation": "The client explicitly specified delivery tracking, booking, or promotional features.",
    },
    {
        "category": "Functional",
        "title": "Portfolio / content showcase features",
        "regex": r"\b(?:project\s+gallery|case\s+stud(?:y|ies)|contact\s+form|resume\s+download|cv\s+download|blog\s+section|testimonials?|social\s+links?)\b",
        "explanation": "The client explicitly requested specific portfolio or content showcase sections.",
    },
    {
        "category": "Design",
        "title": "Explicit design or layout constraint",
        "regex": r"\b(?:dark\s+mode|light\s+mode|mobile[- ]first|wcag|accessibility|brand\s+colors?|figma\s+design|existing\s+logo|minimalist\s+layout)\b",
        "explanation": "The client stated a concrete design, theme, or accessibility requirement.",
    },
]


# Project-type-specific missing information checklists
MISSING_CHECKLISTS: dict[str, list[dict[str, Any]]] = {
    "E-commerce Website": [
        {
            "field_name": "Payment Methods & Gateways",
            "keywords": ["payment", "stripe", "razorpay", "paypal", "upi", "cod", "cash on delivery", "credit card", "checkout"],
            "importance": "Determines gateway integration, PCI compliance, and checkout UX.",
            "question": "Which payment methods and gateways (e.g., Stripe, Razorpay, UPI, Cash on Delivery) should be supported?",
        },
        {
            "field_name": "Delivery & Shipping Arrangements",
            "keywords": ["shipping", "delivery", "courier", "logistics", "dispatch", "shipping rate", "pickup"],
            "importance": "Affects checkout calculations, shipping zones, and carrier API integrations.",
            "question": "How will shipping/delivery be handled (flat rate, weight-based, third-party courier API, or local pickup)?",
        },
        {
            "field_name": "Customer Accounts & Guest Checkout",
            "keywords": ["account", "login", "register", "guest checkout", "sign up", "profile"],
            "importance": "Clarifies whether buyers must register or can purchase as guests.",
            "question": "Should customers be required to create an account, or should guest checkout also be supported?",
        },
        {
            "field_name": "Product & Inventory Management",
            "keywords": ["inventory", "stock", "sku", "variant", "catalog", "admin", "manage product"],
            "importance": "Defines how products, variants (size/color), and stock counts are updated.",
            "question": "How many products/variants do you expect, and who will manage inventory and pricing updates?",
        },
        {
            "field_name": "Order Tracking & Returns Policy",
            "keywords": ["order tracking", "track order", "return", "refund", "cancellation", "invoice"],
            "importance": "Shapes post-purchase workflows, status notifications, and refund handling.",
            "question": "What order tracking statuses, invoicing, and return/refund workflows are needed after purchase?",
        },
        {
            "field_name": "Target Timeline & Budget",
            "keywords": ["week", "month", "deadline", "timeline", "launch", "budget", "$", "₹", "usd", "inr"],
            "importance": "Essential for scoping MVP vs. full release phases realistically.",
            "question": "What is your target launch timeline and approximate budget range?",
        },
    ],
    "College Management System": [
        {
            "field_name": "User Roles & Permissions (RBAC)",
            "keywords": ["admin", "student", "faculty", "teacher", "parent", "staff", "role", "rbac", "hod"],
            "importance": "Defines separate portals, data visibility, and approval workflows.",
            "question": "Which user roles (e.g., Admin, Faculty, Student, Parent, Accountant) need access, and what can each role do?",
        },
        {
            "field_name": "Attendance & Timetable Management",
            "keywords": ["attendance", "timetable", "schedule", "class", "biometric"],
            "importance": "Core daily operational workflow for most academic institutions.",
            "question": "Will faculty mark attendance manually in the system, or does it need biometric/RFID integration and timetable scheduling?",
        },
        {
            "field_name": "Examinations, Grading & Transcripts",
            "keywords": ["exam", "grade", "marks", "result", "gpa", "cgpa", "transcript", "report card"],
            "importance": "Determines grading formulas, result publishing rules, and PDF report cards.",
            "question": "What grading system (GPA/CGPA/percentage) and exam result workflows should the platform support?",
        },
        {
            "field_name": "Fee Management & Online Payments",
            "keywords": ["fee", "tuition", "payment", "receipt", "scholarship", "installment"],
            "importance": "Impacts financial reporting, payment gateway integration, and receipt generation.",
            "question": "Do you need online fee collection, installment tracking, and automated fee receipts?",
        },
        {
            "field_name": "Student Enrollment & Data Migration",
            "keywords": ["admission", "enroll", "migration", "csv", "import", "existing data"],
            "importance": "Clarifies whether legacy student records must be imported at launch.",
            "question": "How many students/faculty will use the system, and do existing records need to be migrated from spreadsheets or another system?",
        },
        {
            "field_name": "Hosting, Privacy & Timeline",
            "keywords": ["cloud", "on-premise", "server", "privacy", "backup", "week", "month", "timeline", "budget"],
            "importance": "Academic records require clear hosting, backup, and delivery timelines.",
            "question": "Do you prefer cloud hosting or on-premise servers, and what is your target rollout date (e.g., start of semester)?",
        },
    ],
    "Portfolio Website": [
        {
            "field_name": "Target Audience & Primary Goal",
            "keywords": ["client", "recruiter", "employer", "hire", "freelance", "agency", "audience"],
            "importance": "Guides copywriting, call-to-action placement, and case study depth.",
            "question": "Who is the primary audience for this portfolio (e.g., hiring managers, freelance clients, or agencies)?",
        },
        {
            "field_name": "Content & Media Assets",
            "keywords": ["case study", "gallery", "video", "pdf", "resume", "cv", "image", "project"],
            "importance": "Determines layout templates, media optimization, and asset preparation.",
            "question": "How many projects/case studies will be showcased, and will you provide the text, images, and resume files?",
        },
        {
            "field_name": "Self-Editing / CMS Requirements",
            "keywords": ["cms", "edit", "update", "admin", "wordpress", "sanity", "blog", "manage"],
            "importance": "Decides whether a static site suffices or a CMS/admin panel is required.",
            "question": "Do you want to add or edit portfolio projects yourself via a CMS/admin dashboard, or is a static site preferred?",
        },
        {
            "field_name": "Contact & Lead Capture",
            "keywords": ["contact form", "email", "calendly", "booking", "inquiry", "whatsapp"],
            "importance": "Ensures visitors have a reliable way to reach out or book a call.",
            "question": "How should visitors contact you (contact form with email alerts, calendar booking link, or direct social links)?",
        },
        {
            "field_name": "Domain, Hosting & SEO",
            "keywords": ["domain", "hosting", "seo", "analytics", "google analytics", "vercel", "netlify"],
            "importance": "Clarifies deployment ownership and search visibility expectations.",
            "question": "Do you already have a domain name and hosting preference, and do you need basic SEO/analytics setup?",
        },
    ],
    "Food Delivery Application": [
        {
            "field_name": "Multi-App / Portal Scope",
            "keywords": ["customer", "restaurant", "vendor", "rider", "driver", "delivery partner", "admin"],
            "importance": "Food delivery platforms often span 3–4 interfaces (Customer, Restaurant, Rider, Admin).",
            "question": "Which interfaces are needed in Phase 1: Customer app, Restaurant partner portal, Delivery rider app, and/or Admin dashboard?",
        },
        {
            "field_name": "Real-Time GPS & Order Tracking",
            "keywords": ["gps", "map", "google maps", "live tracking", "real-time", "location"],
            "importance": "Drives mapping API costs, WebSocket architecture, and mobile permissions.",
            "question": "Do you require live GPS map tracking for riders, or status-based order updates (Confirmed, Preparing, Out for Delivery)?",
        },
        {
            "field_name": "Payment Methods & Commission Model",
            "keywords": ["payment", "upi", "card", "cod", "cash", "stripe", "razorpay", "commission", "payout"],
            "importance": "Defines checkout flows and how restaurant/rider payouts are calculated.",
            "question": "Which payment methods (UPI, cards, wallets, Cash on Delivery) and restaurant commission rules should be supported?",
        },
        {
            "field_name": "Menu, Customization & Service Area",
            "keywords": ["menu", "add-on", "customization", "geofence", "radius", "city", "zone", "pin code"],
            "importance": "Affects cart logic (toppings/sizes) and delivery availability checks.",
            "question": "Will menu items have customizations/add-ons, and how is the delivery service area defined (radius, zip codes, or zones)?",
        },
        {
            "field_name": "Platform (iOS/Android/Web) & Timeline",
            "keywords": ["ios", "android", "web", "flutter", "react native", "week", "month", "timeline", "budget"],
            "importance": "Determines mobile framework choice, store publishing, and release schedule.",
            "question": "Should this launch on iOS, Android, Web, or all three, and what is your target timeline and budget?",
        },
    ],
}

# Fallback checklist for general project types
_DEFAULT_CHECKLIST: list[dict[str, Any]] = [
    {
        "field_name": "Target Platforms & Devices",
        "keywords": ["web", "mobile", "ios", "android", "desktop", "browser", "responsive"],
        "importance": "Determines technical architecture and UI/UX breakpoints.",
        "question": "Which platforms and devices (Web, iOS, Android, Desktop) must be supported?",
    },
    {
        "field_name": "User Roles & Authentication",
        "keywords": ["user", "admin", "login", "auth", "role", "permission", "account"],
        "importance": "Clarifies access control and onboarding flows.",
        "question": "What user roles are needed, and how should users sign in or be onboarded?",
    },
    {
        "field_name": "Third-Party Integrations",
        "keywords": ["api", "integration", "payment", "email", "sms", "crm", "webhook", "stripe", "google"],
        "importance": "Identifies external dependencies and API credentials required.",
        "question": "Are there any third-party services (payments, email/SMS, CRM, analytics) this system must integrate with?",
    },
    {
        "field_name": "Target Timeline & Budget",
        "keywords": ["week", "month", "deadline", "timeline", "launch", "budget", "$", "₹", "usd", "inr"],
        "importance": "Essential for scoping deliverables and milestone planning.",
        "question": "What is your target launch timeline and budget range?",
    },
]


def _find_exact_slice(text: str, start: int, end: int) -> str:
    return text[start:end].strip()


def _split_sentences(text: str) -> list[dict[str, Any]]:
    """Split original text into sentences while preserving exact substrings."""
    sentences: list[dict[str, Any]] = []
    if _NLP is not None:
        doc = _NLP(text)
        for idx, sent in enumerate(doc.sents):
            raw = sent.text.strip()
            if raw:
                sentences.append(
                    {
                        "index": idx,
                        "text": raw,
                        "start_char": sent.start_char,
                        "end_char": sent.end_char,
                    }
                )
    else:
        # Regex sentence segmentation preserving exact character offsets
        for idx, match in enumerate(re.finditer(r"[^.!?\n]+(?:[.!?]+|\n|$)", text)):
            raw = match.group(0).strip()
            if raw:
                start = text.find(raw, match.start())
                sentences.append(
                    {
                        "index": len(sentences),
                        "text": raw,
                        "start_char": start,
                        "end_char": start + len(raw),
                    }
                )
    if not sentences and text.strip():
        sentences.append(
            {
                "index": 0,
                "text": text.strip(),
                "start_char": 0,
                "end_char": len(text),
            }
        )
    return sentences


def _extract_action_clauses_spacy(sent_text: str) -> list[str]:
    """Use spaCy POS/dependency tags when available, or regex verb-object fallback."""
    clauses: list[str] = []
    if _NLP is not None:
        doc = _NLP(sent_text)
        for token in doc:
            if token.pos_ == "VERB" and token.lemma_.lower() in {
                "need",
                "want",
                "require",
                "include",
                "support",
                "allow",
                "enable",
                "provide",
                "have",
                "build",
                "create",
                "integrate",
                "track",
                "manage",
            }:
                objs = [
                    child
                    for child in token.children
                    if child.dep_ in ("dobj", "attr", "oprd", "xcomp", "ccomp")
                ]
                for obj in objs:
                    span_tokens = sorted(list(obj.subtree), key=lambda t: t.i)
                    phrase = " ".join(t.text for t in span_tokens).strip(" .,;:")
                    if len(phrase.split()) >= 2 and len(phrase) <= 120:
                        clauses.append(phrase)
    else:
        pattern = r"\b(?:need|want|require|include|support|allow|enable|provide|integrate|track|manage)\s+(?:to\s+)?([a-z0-9][a-z0-9\s,\-/]{4,80})"
        for match in re.finditer(pattern, sent_text, flags=re.IGNORECASE):
            phrase = match.group(1).strip(" .,;:")
            if len(phrase.split()) >= 2 and len(phrase) <= 100:
                clauses.append(phrase)
    return clauses


def _is_vague_phrase(phrase: str) -> bool:
    lowered = phrase.lower()
    for rule in VAGUE_TERM_RULES:
        if re.search(rule["pattern"], lowered):
            return True
    return False


CONFLICT_RULES: list[dict[str, Any]] = [
    {
        "title": "Offline-only operation vs. real-time cloud features",
        "pattern_a": r"\b(?:completely\s+offline|100%\s+offline|offline[- ]only|without\s+internet|no\s+internet)\b",
        "pattern_b": r"\b(?:real[- ]time\s+(?:cloud|notifications?|tracking|sync)|push\s+notifications?|live\s+gps|cloud\s+sync)\b",
        "explanation": "The request mentions both offline-only operation and real-time cloud-dependent features.",
        "resolution": "Clarify whether the app should be offline-first with background synchronization when connectivity returns.",
    },
    {
        "title": "No authentication vs. personalized or private user data",
        "pattern_a": r"\b(?:no\s+login|without\s+(?:login|accounts?|sign\s*up|authentication)|never\s+log\s*in)\b",
        "pattern_b": r"\b(?:private\s+(?:dashboard|records?|profile)|personalized\s+(?:dashboard|history)|saved\s+addresses?|order\s+history|admin\s+panel)\b",
        "explanation": "The request asks to avoid user login while expecting private or user-specific saved state.",
        "resolution": "Confirm whether guest/anonymous sessions suffice or if lightweight authentication (magic link/OTP) is required for private data.",
    },
    {
        "title": "Zero third-party APIs vs. named external integrations",
        "pattern_a": r"\b(?:no\s+third[- ]party\s+apis?|zero\s+external\s+(?:apis?|services?|libraries?))\b",
        "pattern_b": r"\b(?:stripe|razorpay|paypal|twilio|sendgrid|google\s+maps|oauth|firebase|aws)\b",
        "explanation": "The request restricts third-party services while naming specific external providers.",
        "resolution": "Clarify which external services are approved exceptions versus which capabilities must be self-hosted.",
    },
    {
        "title": "Static-only site vs. dynamic transactional workflows",
        "pattern_a": r"\b(?:100%\s+static|static\s+html\s+only|no\s+backend|no\s+database)\b",
        "pattern_b": r"\b(?:checkout|shopping\s+cart|user\s+accounts?|login|inventory\s+management|order\s+tracking)\b",
        "explanation": "Dynamic transactional features (carts, accounts, inventory) typically require backend APIs or serverless state.",
        "resolution": "Confirm whether a lightweight serverless/headless backend is acceptable alongside a static frontend.",
    },
]


def detect_potential_conflicts(sentences: list[dict[str, Any]], original_text: str) -> list[dict[str, Any]]:
    """Detect competing or potentially conflicting constraints across the client request."""
    conflicts: list[dict[str, Any]] = []
    for rule in CONFLICT_RULES:
        m_a = re.search(rule["pattern_a"], original_text, flags=re.IGNORECASE)
        m_b = re.search(rule["pattern_b"], original_text, flags=re.IGNORECASE)
        if m_a and m_b:
            phrase_a = _find_exact_slice(original_text, m_a.start(), m_a.end())
            phrase_b = _find_exact_slice(original_text, m_b.start(), m_b.end())
            conflicts.append(
                {
                    "title": rule["title"],
                    "evidence_a": phrase_a,
                    "evidence_b": phrase_b,
                    "explanation": rule["explanation"],
                    "suggested_resolution": rule["resolution"],
                    "classification": "Potential Conflict",
                }
            )
    return conflicts


def generate_technical_recommendations(
    project_type: str,
    confirmed: list[dict[str, Any]],
    unclear: list[dict[str, Any]],
    missing: list[dict[str, Any]],
    conflicts: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """Produce deterministic, evidence-linked technical considerations."""
    recs: list[dict[str, str]] = []
    categories = {c.get("category", "") for c in confirmed}
    titles_joined = " ".join(c.get("title", "").lower() for c in confirmed)

    if "Integration" in categories or "payment" in titles_joined:
        recs.append(
            {
                "area": "Payments & Webhooks",
                "recommendation": "Use hosted/tokenized checkout (e.g., Stripe Checkout or Razorpay Orders) with verified webhook signature handling to keep PCI-DSS scope minimal.",
                "basis": "Derived from confirmed payment/integration requirements.",
            }
        )
    if "User" in categories or "authentication" in titles_joined:
        recs.append(
            {
                "area": "Access Control & Auth",
                "recommendation": "Implement role-based access control (RBAC) middleware and enforce ownership checks on every protected API endpoint.",
                "basis": "Derived from confirmed multi-role or authentication requirements.",
            }
        )
    if conflicts:
        recs.append(
            {
                "area": "Architecture Trade-offs",
                "recommendation": "Resolve flagged constraint conflicts (such as offline-first sync or auth vs. guest access) before finalizing the database and API schema.",
                "basis": f"Derived from {len(conflicts)} potential conflict(s) detected.",
            }
        )
    if unclear:
        recs.append(
            {
                "area": "Measurable Acceptance Criteria",
                "recommendation": "Convert qualitative goals ('modern', 'fast', 'scalable') into measurable SLAs (e.g., LCP < 2.5s, target concurrent users) during discovery.",
                "basis": f"Derived from {len(unclear)} unclear statement(s).",
            }
        )
    if not recs:
        recs.append(
            {
                "area": f"{project_type} Baseline",
                "recommendation": "Establish a modular API + relational schema and confirm Phase 1 MVP boundaries before sprint estimation.",
                "basis": "Standard requirement engineering baseline.",
            }
        )
    return recs


def assess_project_risks(
    confirmed: list[dict[str, Any]],
    unclear: list[dict[str, Any]],
    missing: list[dict[str, Any]],
    conflicts: list[dict[str, Any]],
    vague_terms: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """Assess delivery risks strictly grounded in the observed analysis findings."""
    risks: list[dict[str, str]] = []
    if conflicts:
        risks.append(
            {
                "level": "High",
                "risk": "Conflicting Technical Constraints",
                "detail": f"{len(conflicts)} potential conflict(s) may require architectural redesign if not clarified before build.",
            }
        )
    if len(unclear) >= 2 or any("etc" in (v.get("term") or "").lower() for v in vague_terms):
        risks.append(
            {
                "level": "High" if len(unclear) >= 3 else "Medium",
                "risk": "Scope Creep & Ambiguity",
                "detail": f"{len(unclear)} vague/open-ended statement(s) leave acceptance criteria subjective.",
            }
        )
    if len(missing) >= 3:
        risks.append(
            {
                "level": "Medium",
                "risk": "Unconfirmed Domain Scope",
                "detail": f"{len(missing)} standard domain area(s) for this project type were not mentioned yet.",
            }
        )
    if not any((c.get("category") or "").lower() == "budget" for c in confirmed):
        risks.append(
            {
                "level": "Medium",
                "risk": "Unbounded Budget",
                "detail": "No explicit budget range was stated, which can misalign MVP vs. full-feature expectations.",
            }
        )
    return risks


def generate_clarification_questions(
    unclear_requirements: list[dict[str, Any]],
    missing_information: list[dict[str, Any]],
    project_type: str,
    potential_conflicts: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Generate deduplicated, project-specific clarification questions."""
    questions: list[dict[str, Any]] = []
    seen_texts: set[str] = set()

    for conflict in potential_conflicts or []:
        q_text = (conflict.get("suggested_resolution") or "").strip()
        if q_text and q_text.lower() not in seen_texts:
            seen_texts.add(q_text.lower())
            questions.append(
                {
                    "question": q_text,
                    "source": "Potential Conflict",
                    "related_to": conflict.get("title", "Constraint Conflict"),
                    "priority": "High",
                }
            )

    for item in unclear_requirements:
        q_text = (item.get("suggested_clarification") or "").strip()
        if q_text and q_text.lower() not in seen_texts:
            seen_texts.add(q_text.lower())
            questions.append(
                {
                    "question": q_text,
                    "source": "Unclear Requirement",
                    "related_to": item.get("vague_phrase") or item.get("category", "General"),
                    "priority": "High",
                }
            )

    for item in missing_information:
        q_text = (item.get("suggested_question") or "").strip()
        if q_text and q_text.lower() not in seen_texts:
            seen_texts.add(q_text.lower())
            questions.append(
                {
                    "question": q_text,
                    "source": "Missing Information",
                    "related_to": f"{item.get('field_name', 'Scope')} ({project_type})",
                    "priority": "Medium",
                }
            )

    return questions


def analyze_requirements(
    client_request: str,
    project_type: str,
    project_name: str = "",
) -> dict[str, Any]:
    """
    Run the 8-stage NLP requirement analysis pipeline on a client's request.
    """
    # Stage 1: Text Preprocessing (preserve original text for exact evidence matching)
    original_text = client_request.strip()
    normalized_text = re.sub(r"[ \t]+", " ", original_text)
    sentences = _split_sentences(original_text)

    confirmed_requirements: list[dict[str, Any]] = []
    unclear_requirements: list[dict[str, Any]] = []
    vague_terms: list[dict[str, Any]] = []
    evidence_items: list[dict[str, Any]] = []

    seen_confirmed_keys: set[tuple[str, str]] = set()
    seen_vague_keys: set[tuple[str, str]] = set()

    # Stage 2, 3, 4, 6: Sentence-level extraction, classification & exact evidence matching
    for sent in sentences:
        sent_text = sent["text"]
        sent_tags: list[str] = []

        # 2a. Confirmed pattern matching
        for rule in CONFIRMED_PATTERNS:
            match = re.search(rule["regex"], sent_text, flags=re.IGNORECASE)
            if match:
                evidence_phrase = _find_exact_slice(sent_text, match.start(), match.end())
                key = (rule["title"], evidence_phrase.lower())
                if evidence_phrase and key not in seen_confirmed_keys:
                    seen_confirmed_keys.add(key)
                    confirmed_requirements.append(
                        {
                            "title": rule["title"],
                            "evidence_phrase": evidence_phrase,
                            "original_sentence": sent_text,
                            "category": rule["category"],
                            "explanation": rule["explanation"],
                            "manual_review": False,
                        }
                    )
                    if "confirmed" not in sent_tags:
                        sent_tags.append("confirmed")

        # 2b. spaCy dependency extraction for concrete action clauses not already captured
        action_clauses = _extract_action_clauses_spacy(sent_text)
        for clause in action_clauses:
            if not _is_vague_phrase(clause) and len(clause.split()) >= 3:
                # Verify exact substring exists in original sentence (case-insensitive)
                idx = sent_text.lower().find(clause.lower())
                if idx != -1:
                    exact_clause = sent_text[idx : idx + len(clause)]
                    already_covered = any(
                        exact_clause.lower() in c["evidence_phrase"].lower()
                        or c["evidence_phrase"].lower() in exact_clause.lower()
                        for c in confirmed_requirements
                        if c["original_sentence"] == sent_text
                    )
                    if not already_covered:
                        title = f"Requested capability: {exact_clause[:60]}"
                        key = (title.lower(), exact_clause.lower())
                        if key not in seen_confirmed_keys:
                            seen_confirmed_keys.add(key)
                            confirmed_requirements.append(
                                {
                                    "title": title,
                                    "evidence_phrase": exact_clause,
                                    "original_sentence": sent_text,
                                    "category": "Functional",
                                    "explanation": "Explicitly requested capability extracted from client statement.",
                                    "manual_review": False,
                                }
                            )
                            if "confirmed" not in sent_tags:
                                sent_tags.append("confirmed")

        # 4. Vague term & unclear requirement detection
        for v_rule in VAGUE_TERM_RULES:
            for match in re.finditer(v_rule["pattern"], sent_text, flags=re.IGNORECASE):
                evidence_phrase = _find_exact_slice(sent_text, match.start(), match.end())
                v_key = (v_rule["term"], sent_text.lower())
                if evidence_phrase and v_key not in seen_vague_keys:
                    seen_vague_keys.add(v_key)
                    vague_terms.append(
                        {
                            "term": v_rule["term"],
                            "evidence_phrase": evidence_phrase,
                            "original_sentence": sent_text,
                            "reason": v_rule["reason"],
                        }
                    )
                    unclear_requirements.append(
                        {
                            "vague_phrase": evidence_phrase,
                            "evidence_phrase": evidence_phrase,
                            "original_sentence": sent_text,
                            "category": "Clarity / Specification",
                            "why_unclear": v_rule["reason"],
                            "suggested_clarification": v_rule["question"],
                            "manual_review": False,
                        }
                    )
                    if "unclear" not in sent_tags:
                        sent_tags.append("unclear")

        evidence_items.append(
            {
                "sentence_index": sent["index"],
                "sentence": sent_text,
                "tags": sent_tags if sent_tags else ["context"],
            }
        )

    # Stage 5: Missing Information detection using project-type-specific checklist
    checklist = MISSING_CHECKLISTS.get(project_type, _DEFAULT_CHECKLIST)
    lowered_full = normalized_text.lower()
    if _NLP is not None:
        doc_full = _NLP(lowered_full)
        lemmas = {token.lemma_.lower() for token in doc_full}
    else:
        lemmas = set(re.findall(r"[a-z0-9]+", lowered_full))

    missing_information: list[dict[str, Any]] = []
    for item in checklist:
        found = False
        for kw in item["keywords"]:
            if re.search(rf"\b{re.escape(kw.lower())}\b", lowered_full) or kw.lower() in lemmas:
                found = True
                break
        if not found:
            missing_information.append(
                {
                    "field_name": item["field_name"],
                    "importance": item["importance"],
                    "suggested_question": item["question"],
                    "is_mandatory": False,
                    "note": "Not mentioned in client request — confirm whether this is needed.",
                }
            )

    # Stage 6: Contradiction / Potential Conflict Detection
    potential_conflicts = detect_potential_conflicts(sentences, original_text)

    # Stage 7: Hybrid Scikit-learn ML Sentence Classification
    ml_dir = os.environ.get("ML_MODEL_DIR") or _DEFAULT_ML_DIR
    sentence_texts = [s["text"] for s in sentences]
    try:
        ml_batch = predict_sentence_batch(sentence_texts, ml_dir)
    except Exception:
        ml_batch = []

    ml_predictions = {
        "model_name": ml_batch[0]["model_name"] if ml_batch else "unavailable",
        "is_prototype_model": True,
        "per_sentence": [
            {"sentence_index": s["index"], "sentence": s["text"], **pred}
            for s, pred in zip(sentences, ml_batch)
        ],
    }

    # Stage 8: Technical Recommendations, Risk Assessment & Clarification Questions
    technical_recommendations = generate_technical_recommendations(
        project_type=project_type,
        confirmed=confirmed_requirements,
        unclear=unclear_requirements,
        missing=missing_information,
        conflicts=potential_conflicts,
    )
    risk_assessment = assess_project_risks(
        confirmed=confirmed_requirements,
        unclear=unclear_requirements,
        missing=missing_information,
        conflicts=potential_conflicts,
        vague_terms=vague_terms,
    )
    clarification_questions = generate_clarification_questions(
        unclear_requirements=unclear_requirements,
        missing_information=missing_information,
        project_type=project_type,
        potential_conflicts=potential_conflicts,
    )

    # Stage 9: Summary & Statistics
    total_signals = len(confirmed_requirements) + len(unclear_requirements) + len(missing_information)
    clarity_score = (
        round((len(confirmed_requirements) / total_signals) * 100)
        if total_signals > 0
        else 50
    )

    summary_parts = [
        f"Analyzed {len(sentences)} sentence(s) for '{project_name or project_type}' ({project_type}).",
        f"Identified {len(confirmed_requirements)} confirmed requirement(s), "
        f"{len(unclear_requirements)} unclear statement(s), and "
        f"{len(missing_information)} missing/unconfirmed project field(s).",
    ]
    if potential_conflicts:
        summary_parts.append(
            f"Flagged {len(potential_conflicts)} potential requirement conflict(s) for clarification."
        )
    if vague_terms:
        summary_parts.append(
            f"Detected {len(vague_terms)} vague expression(s) that require concrete client clarification."
        )

    return {
        "summary": " ".join(summary_parts),
        "confirmed_requirements": confirmed_requirements,
        "unclear_requirements": unclear_requirements,
        "missing_information": missing_information,
        "potential_conflicts": potential_conflicts,
        "vague_terms": vague_terms,
        "evidence": evidence_items,
        "clarification_questions": clarification_questions,
        "technical_recommendations": technical_recommendations,
        "risk_assessment": risk_assessment,
        "ml_predictions": ml_predictions,
        "analysis_source": "local_ml_nlp",
        "statistics": {
            "total_sentences": len(sentences),
            "confirmed_count": len(confirmed_requirements),
            "unclear_count": len(unclear_requirements),
            "missing_count": len(missing_information),
            "conflicts_count": len(potential_conflicts),
            "vague_terms_count": len(vague_terms),
            "questions_count": len(clarification_questions),
            "clarity_score": clarity_score,
        },
    }
