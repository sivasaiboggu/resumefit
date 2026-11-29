/**
 * Skill taxonomy with synonyms. Used by JD analysis (matching JD text to
 * known skills), the match scorer, and the validator (which only allows
 * skills that appear in the source resume or are user-confirmed).
 *
 * Keep this list honest: it maps surface forms to one canonical name.
 * Adding a synonym here does not add a skill to anyone's resume.
 */

export interface SkillEntry {
  canonical: string;
  synonyms: string[];
  category: "language" | "framework" | "ai" | "data" | "cloud" | "tool" | "practice";
}

export const SKILL_TAXONOMY: SkillEntry[] = [
  { canonical: "Python", synonyms: ["python3", "py"], category: "language" },
  { canonical: "TypeScript", synonyms: ["ts", "typescript"], category: "language" },
  { canonical: "JavaScript", synonyms: ["js", "es6", "ecmascript"], category: "language" },
  { canonical: "Go", synonyms: ["golang"], category: "language" },
  { canonical: "Java", synonyms: [], category: "language" },
  { canonical: "C++", synonyms: ["cpp"], category: "language" },
  { canonical: "SQL", synonyms: ["mysql", "sqlite"], category: "language" },
  { canonical: "Rust", synonyms: [], category: "language" },
  { canonical: "React", synonyms: ["react.js", "reactjs", "next.js", "nextjs"], category: "framework" },
  { canonical: "Next.js", synonyms: ["nextjs", "next.js"], category: "framework" },
  { canonical: "Node.js", synonyms: ["node", "nodejs", "express", "express.js"], category: "framework" },
  { canonical: "FastAPI", synonyms: ["fastapi"], category: "framework" },
  { canonical: "Django", synonyms: [], category: "framework" },
  { canonical: "Flask", synonyms: [], category: "framework" },
  { canonical: "LangChain", synonyms: ["langchain"], category: "ai" },
  { canonical: "LangGraph", synonyms: ["langgraph"], category: "ai" },
  { canonical: "RAG", synonyms: ["retrieval-augmented generation", "retrieval augmented generation"], category: "ai" },
  { canonical: "LLMs", synonyms: ["large language models", "llm", "gpt", "generative ai", "genai"], category: "ai" },
  { canonical: "Prompt Engineering", synonyms: ["prompting", "prompt design"], category: "ai" },
  { canonical: "PyTorch", synonyms: ["torch"], category: "ai" },
  { canonical: "TensorFlow", synonyms: [], category: "ai" },
  { canonical: "BERT", synonyms: ["transformers", "hugging face"], category: "ai" },
  { canonical: "Embeddings", synonyms: ["vector embeddings", "embedding models"], category: "ai" },
  { canonical: "Agents", synonyms: ["ai agents", "agentic ai", "autonomous agents", "tool use", "function calling"], category: "ai" },
  { canonical: "Vector Databases", synonyms: ["pinecone", "chroma", "weaviate", "faiss", "pgvector"], category: "data" },
  { canonical: "PostgreSQL", synonyms: ["postgres"], category: "data" },
  { canonical: "MongoDB", synonyms: ["mongo"], category: "data" },
  { canonical: "Redis", synonyms: [], category: "data" },
  { canonical: "AWS", synonyms: ["amazon web services", "ec2", "s3", "lambda"], category: "cloud" },
  { canonical: "Docker", synonyms: ["containers", "containerization"], category: "cloud" },
  { canonical: "Kubernetes", synonyms: ["k8s"], category: "cloud" },
  { canonical: "Terraform", synonyms: ["iac", "infrastructure as code"], category: "cloud" },
  { canonical: "Git", synonyms: ["github", "git workflows", "version control"], category: "tool" },
  { canonical: "CI/CD", synonyms: ["ci/cd", "github actions", "continuous integration"], category: "tool" },
  { canonical: "REST APIs", synonyms: ["rest", "restful apis", "api design", "api development"], category: "practice" },
  { canonical: "GraphQL", synonyms: [], category: "practice" },
  { canonical: "Testing", synonyms: ["unit testing", "pytest", "jest", "vitest"], category: "practice" },
  { canonical: "System Design", synonyms: ["distributed systems"], category: "practice" },
  { canonical: "Data Structures", synonyms: ["algorithms", "dsa"], category: "practice" },
  { canonical: "Machine Learning", synonyms: ["ml", "scikit-learn", "sklearn"], category: "ai" },
  { canonical: "NLP", synonyms: ["natural language processing"], category: "ai" },
  { canonical: "Computer Vision", synonyms: ["cv", "opencv"], category: "ai" },
  { canonical: "Tailwind CSS", synonyms: ["tailwind"], category: "framework" },
  { canonical: "Firebase", synonyms: ["firestore"], category: "cloud" },
  { canonical: "GCP", synonyms: ["google cloud"], category: "cloud" },
  { canonical: "Groq", synonyms: ["groq api"], category: "ai" },
  { canonical: "OpenAI", synonyms: ["openai api", "chatgpt"], category: "ai" },
  { canonical: "Gemini", synonyms: ["google gemini", "gemini api"], category: "ai" },
  { canonical: "Excel", synonyms: ["spreadsheets"], category: "tool" },
  { canonical: "Power BI", synonyms: ["powerbi"], category: "tool" },
  { canonical: "Pandas", synonyms: [], category: "data" },
  { canonical: "NumPy", synonyms: [], category: "data" },
];

/** All surface forms (canonical + synonyms), lowercased, for matching. */
export function skillSurfaceForms(): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of SKILL_TAXONOMY) {
    map.set(entry.canonical.toLowerCase(), entry.canonical);
    for (const syn of entry.synonyms) map.set(syn.toLowerCase(), entry.canonical);
  }
  return map;
}

export const ALL_SKILL_NAMES = new Set(
  SKILL_TAXONOMY.map((s) => s.canonical.toLowerCase()),
);

/** Seniority bands, in order. */
export const SENIORITY_BANDS = ["intern", "entry", "junior", "mid", "senior", "lead", "staff"] as const;
export type SeniorityBand = (typeof SENIORITY_BANDS)[number];

export const SENIORITY_KEYWORDS: Record<SeniorityBand, string[]> = {
  intern: ["intern", "internship", "student", "fresher", "fresh graduate", "final year"],
  entry: ["entry level", "entry-level", "0-1 years", "0 to 1 year", "0-2 years", "new grad", "new graduate"],
  junior: ["junior", "1-2 years", "1-3 years", "1+ years", "early career"],
  mid: ["mid-level", "mid level", "2-4 years", "3-5 years", "3+ years"],
  senior: ["senior", "5+ years", "5-8 years", "experienced"],
  lead: ["lead", "tech lead", "team lead"],
  staff: ["staff", "principal", "architect"],
};

export const DOMAIN_KEYWORDS: Record<string, string[]> = {
  "AI / ML": ["machine learning", "ai", "llm", "agent", "rag", "nlp", "model", "prompt", "generative"],
  Backend: ["backend", "api", "server", "database", "microservices", "fastapi", "node"],
  Frontend: ["frontend", "react", "ui", "javascript", "typescript", "web app"],
  Data: ["data", "analytics", "sql", "pipeline", "etl", "dashboard", "power bi", "excel"],
  "Cloud / DevOps": ["cloud", "aws", "docker", "kubernetes", "devops", "terraform", "ci/cd"],
  "Full Stack": ["full stack", "full-stack", "end-to-end", "mern"],
};
