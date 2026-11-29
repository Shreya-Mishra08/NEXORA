import { GoogleGenAI, Type } from '@google/genai';
import type {
  LearningProgress,
  RecommendedSkillItem,
  RoadmapStep,
  Skill,
  SkillCategory,
  SkillGapItem,
  StudentProfile,
} from '../src/types/skillorbit.ts';

export interface CareerAnalysisPayload {
  source: 'gemini' | 'rule_based_fallback';
  fallback_reason: string | null;
  summary: string;
  readiness_score: number;
  skill_gaps: SkillGapItem[];
  recommended_skills: RecommendedSkillItem[];
  roadmap_steps: RoadmapStep[];
}

interface RoleMatrixItem {
  name: string;
  category: SkillCategory;
  targetProgress: number;
  estimatedHours: number;
  reason: string;
  resources: string[];
}

const ROLE_MATRICES: Record<string, RoleMatrixItem[]> = {
  fullstack: [
    {
      name: 'TypeScript & React',
      category: 'Frontend',
      targetProgress: 85,
      estimatedHours: 20,
      reason: 'Core typed frontend architecture for modern web internships.',
      resources: ['React Official Docs', 'TypeScript Handbook'],
    },
    {
      name: 'REST APIs & Backend Architecture',
      category: 'Backend',
      targetProgress: 80,
      estimatedHours: 22,
      reason: 'Required for designing authenticated CRUD services, validation, and pagination.',
      resources: ['Django REST Framework Docs', 'HTTP API Design Guide'],
    },
    {
      name: 'SQL & Relational Schema Design',
      category: 'Database',
      targetProgress: 75,
      estimatedHours: 16,
      reason: 'Essential for normalized schemas, indexing, and query optimization.',
      resources: ['Use The Index, Luke', 'MySQL 8 Reference'],
    },
    {
      name: 'Docker & CI/CD Pipelines',
      category: 'Cloud & DevOps',
      targetProgress: 70,
      estimatedHours: 14,
      reason: 'Bridges local development to reproducible cloud deployments.',
      resources: ['Docker Getting Started', 'GitHub Actions Docs'],
    },
    {
      name: 'Data Structures & Algorithms',
      category: 'Core CS',
      targetProgress: 80,
      estimatedHours: 25,
      reason: 'Directly evaluated in internship online assessments and technical interviews.',
      resources: ['NeetCode Roadmap', 'Algorithms Visualized'],
    },
  ],
  ai: [
    {
      name: 'Python & Applied ML Workflows',
      category: 'AI / ML',
      targetProgress: 85,
      estimatedHours: 24,
      reason: 'Primary language ecosystem for model integration, data preprocessing, and evaluation.',
      resources: ['Python Data Science Handbook', 'Scikit-Learn User Guide'],
    },
    {
      name: 'Structured LLM Engineering & Evals',
      category: 'AI / ML',
      targetProgress: 80,
      estimatedHours: 18,
      reason: 'Ensures deterministic JSON schemas, tool calling, and measurable prompt accuracy.',
      resources: ['Google Gemini API Docs', 'DeepLearning.AI LLM Evaluations'],
    },
    {
      name: 'API Backend & Async Services',
      category: 'Backend',
      targetProgress: 75,
      estimatedHours: 16,
      reason: 'Necessary to serve AI workflows safely without exposing provider keys.',
      resources: ['Django REST Framework', 'FastAPI / Express Patterns'],
    },
    {
      name: 'Docker & Model Serving Basics',
      category: 'Cloud & DevOps',
      targetProgress: 70,
      estimatedHours: 14,
      reason: 'Standardizes environment dependencies for AI services in production.',
      resources: ['Docker Compose Guide'],
    },
    {
      name: 'Vector Search & Relational Databases',
      category: 'Database',
      targetProgress: 75,
      estimatedHours: 14,
      reason: 'Supports semantic retrieval alongside structured user records.',
      resources: ['Embeddings & Retrieval Guide'],
    },
  ],
  data: [
    {
      name: 'SQL & Analytical Querying',
      category: 'Database',
      targetProgress: 85,
      estimatedHours: 18,
      reason: 'Window functions, CTEs, and aggregations are core to data internship screens.',
      resources: ['Mode SQL Tutorial', 'MySQL Window Functions'],
    },
    {
      name: 'Python, Pandas & Data Cleaning',
      category: 'AI / ML',
      targetProgress: 85,
      estimatedHours: 20,
      reason: 'Required for exploratory analysis, feature engineering, and automated reporting.',
      resources: ['Pandas User Guide'],
    },
    {
      name: 'Statistics & Experimentation (A/B Testing)',
      category: 'Core CS',
      targetProgress: 75,
      estimatedHours: 16,
      reason: 'Needed to design valid product experiments and interpret confidence intervals.',
      resources: ['StatQuest Foundations'],
    },
    {
      name: 'Data Visualization & Dashboards',
      category: 'Frontend',
      targetProgress: 75,
      estimatedHours: 12,
      reason: 'Communicates insights clearly to product and engineering stakeholders.',
      resources: ['Storytelling with Data'],
    },
  ],
};

function selectMatrixForGoal(careerGoal: string): RoleMatrixItem[] {
  const normalized = careerGoal.toLowerCase();
  if (normalized.includes('data') || normalized.includes('analyst')) {
    return ROLE_MATRICES.data;
  }
  if (normalized.includes('ai') || normalized.includes('ml') || normalized.includes('machine')) {
    return ROLE_MATRICES.ai;
  }
  return ROLE_MATRICES.fullstack;
}

export function generateRuleBasedRecommendation(
  profile: Pick<StudentProfile, 'career_goal' | 'branch' | 'semester'>,
  skills: Skill[],
  courses: LearningProgress[],
  fallbackReason: string
): CareerAnalysisPayload {
  const matrix = selectMatrixForGoal(profile.career_goal);
  const skillGaps: SkillGapItem[] = [];
  const recommendedSkills: RecommendedSkillItem[] = [];

  let matchedScoreSum = 0;

  for (const target of matrix) {
    const tokens = target.name
      .toLowerCase()
      .split(/[\s&,/()]+/)
      .filter((t) => t.length > 2);

    const bestMatch = skills.reduce<Skill | null>((best, current) => {
      const lowerName = current.name.toLowerCase();
      const hits = tokens.filter((tok) => lowerName.includes(tok)).length;
      if (hits === 0 && current.category !== target.category) return best;
      if (!best) return current;
      return current.progress > best.progress ? current : best;
    }, null);

    const currentProgress = bestMatch ? bestMatch.progress : 0;
    const ratio = Math.min(1, currentProgress / target.targetProgress);
    matchedScoreSum += ratio * 100;

    if (currentProgress < target.targetProgress) {
      const deficit = target.targetProgress - currentProgress;
      const impact: 'Critical' | 'High' | 'Moderate' =
        deficit >= 40 ? 'Critical' : deficit >= 20 ? 'High' : 'Moderate';

      skillGaps.push({
        skill: bestMatch ? `${target.name} (via ${bestMatch.name})` : target.name,
        current_level: bestMatch ? `${bestMatch.level} (${bestMatch.progress}%)` : 'Not tracked yet (0%)',
        target_level: `${target.targetProgress}%+ proficiency`,
        impact,
        reason: target.reason,
      });

      recommendedSkills.push({
        name: target.name,
        category: target.category,
        priority: deficit >= 35 ? 'High' : deficit >= 15 ? 'Medium' : 'Low',
        estimated_hours: target.estimatedHours,
        reasoning: target.reason,
        resources: target.resources,
      });
    }
  }

  const avgCourseProgress =
    courses.length > 0
      ? courses.reduce((sum, c) => sum + c.progress_percent, 0) / courses.length
      : 40;

  const matrixScore = matrix.length > 0 ? matchedScoreSum / matrix.length : 50;
  const readinessScore = Math.max(
    18,
    Math.min(96, Math.round(matrixScore * 0.78 + avgCourseProgress * 0.22))
  );

  const topFocus = recommendedSkills.slice(0, 2).map((r) => r.name);
  const secondaryFocus = recommendedSkills.slice(2, 4).map((r) => r.name);

  const roadmapSteps: RoadmapStep[] = [
    {
      phase: 'Phase 1',
      title: 'Close Core Foundation Gaps',
      duration: 'Weeks 1–2',
      focus_skills: topFocus.length > 0 ? topFocus : ['Core CS & API Fundamentals'],
      action_steps: [
        topFocus[0]
          ? `Dedicate 6–8 hours/week to ${topFocus[0]} with hands-on mini-tasks.`
          : 'Audit core competencies against target internship job descriptions.',
        'Log active learning milestones in the Courses tab and update skill percentages weekly.',
      ],
    },
    {
      phase: 'Phase 2',
      title: 'Build Portfolio Proof & Testing',
      duration: 'Weeks 3–4',
      focus_skills:
        secondaryFocus.length > 0 ? secondaryFocus : ['End-to-End Integration & Deployment'],
      action_steps: [
        'Ship one end-to-end project demonstrating authenticated APIs, relational data, and tests.',
        'Attach verified project links and certificates to your SkillOrbit profile.',
      ],
    },
    {
      phase: 'Phase 3',
      title: 'Targeted Internship Sprints & Mock Interviews',
      duration: 'Weeks 5–6',
      focus_skills: ['System Design', 'Problem Solving', 'Resume Storytelling'],
      action_steps: [
        `Target 5–8 ${profile.career_goal} internship openings with tailored project bullets.`,
        'Track every OA and interview stage inside the Kanban board with deadline reminders.',
      ],
    },
  ];

  const summary =
    skillGaps.length === 0
      ? `Your tracked skills align strongly with ${profile.career_goal} expectations. Focus on shipping measurable portfolio projects and converting active applications into interviews.`
      : `Based on your goal (${profile.career_goal}) and ${skills.length} tracked skills, your current readiness is ${readinessScore}%. Prioritizing ${skillGaps
          .slice(0, 2)
          .map((g) => g.skill.split(' (')[0])
          .join(' and ')} will yield the highest interview readiness gain.`;

  return {
    source: 'rule_based_fallback',
    fallback_reason: fallbackReason,
    summary,
    readiness_score: readinessScore,
    skill_gaps: skillGaps,
    recommended_skills: recommendedSkills,
    roadmap_steps: roadmapSteps,
  };
}

export async function generateCareerAnalysis(
  profile: Pick<StudentProfile, 'career_goal' | 'branch' | 'semester'>,
  skills: Skill[],
  courses: LearningProgress[]
): Promise<CareerAnalysisPayload> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return generateRuleBasedRecommendation(
      profile,
      skills,
      courses,
      'Gemini API key is not configured on the server; showing rule-based career engine analysis.'
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 10000,
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // Send ONLY necessary profile goal/branch/semester + skills + learning progress (no PII)
    const minimalContext = {
      career_goal: profile.career_goal,
      academic_branch: profile.branch || 'Computer Science',
      semester: profile.semester,
      current_skills: skills.map((s) => ({
        name: s.name,
        category: s.category,
        level: s.level,
        progress_percent: s.progress,
      })),
      learning_progress: courses.map((c) => ({
        course_title: c.course_title,
        category: c.category,
        progress_percent: c.progress_percent,
        status: c.status,
      })),
    };

    const prompt = `You are a senior engineering career coach advising a college student.
Analyze the student's career goal, current skills, and course progress below, and return a structured, realistic, practical career readiness assessment and learning roadmap.
Keep recommendations concrete, tailored to college internship hiring, and grounded strictly in the provided data.

Student data:
${JSON.stringify(minimalContext, null, 2)}`;

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Return concise, practical engineering career guidance as valid JSON matching the requested schema. Do not invent fake credentials.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readiness_score: {
                type: Type.INTEGER,
                description: 'Integer 0-100 reflecting realistic internship readiness for the target role.',
              },
              summary: {
                type: Type.STRING,
                description: '2-3 sentence objective summary of strengths and top priority gaps.',
              },
              skill_gaps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    current_level: { type: Type.STRING },
                    target_level: { type: Type.STRING },
                    impact: { type: Type.STRING, enum: ['Critical', 'High', 'Moderate'] },
                    reason: { type: Type.STRING },
                  },
                  required: ['skill', 'current_level', 'target_level', 'impact', 'reason'],
                },
              },
              recommended_skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      enum: ['Frontend', 'Backend', 'AI / ML', 'Database', 'Cloud & DevOps', 'Core CS'],
                    },
                    priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
                    estimated_hours: { type: Type.INTEGER },
                    reasoning: { type: Type.STRING },
                    resources: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['name', 'category', 'priority', 'estimated_hours', 'reasoning', 'resources'],
                },
              },
              roadmap_steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    title: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    focus_skills: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    action_steps: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['phase', 'title', 'duration', 'focus_skills', 'action_steps'],
                },
              },
            },
            required: ['readiness_score', 'summary', 'skill_gaps', 'recommended_skills', 'roadmap_steps'],
          },
        },
      }),
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('Gemini API request timed out')), 10000);
      }),
    ]).finally(() => {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('Empty response from Gemini API');
    }

    const parsed = JSON.parse(rawText) as Omit<CareerAnalysisPayload, 'source' | 'fallback_reason'>;
    return {
      source: 'gemini',
      fallback_reason: null,
      readiness_score: Math.max(0, Math.min(100, Math.round(Number(parsed.readiness_score) || 65))),
      summary: parsed.summary || 'Analysis completed.',
      skill_gaps: Array.isArray(parsed.skill_gaps) ? parsed.skill_gaps : [],
      recommended_skills: Array.isArray(parsed.recommended_skills) ? parsed.recommended_skills : [],
      roadmap_steps: Array.isArray(parsed.roadmap_steps) ? parsed.roadmap_steps : [],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream Gemini service unavailable';
    return generateRuleBasedRecommendation(
      profile,
      skills,
      courses,
      `Gemini API unavailable (${message}); displaying deterministic rule-based career recommendation.`
    );
  }
}
