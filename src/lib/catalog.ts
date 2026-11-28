export const PROGRAMMING_SKILLS = [
  "Python",
  "TypeScript",
  "JavaScript",
  "C++",
  "C",
  "Java",
  "Go",
  "Rust",
  "SQL",
  "React",
  "Next.js",
  "Node.js",
  "FastAPI",
  "PyTorch",
  "Docker",
  "Git & GitHub",
] as const;

export const INTEREST_AREAS = [
  {
    slug: "python",
    name: "Python",
    topic: "Language & Ecosystem",
    tagline: "CLI tools, automation, backend services, and Pythonic OSS.",
    technologies: ["Python", "FastAPI", "pytest"],
  },
  {
    slug: "ai-ml",
    name: "AI & ML",
    topic: "Machine Learning",
    tagline: "Open-source models, evaluation tooling, and ML pipelines.",
    technologies: ["Python", "PyTorch", "Hugging Face"],
  },
  {
    slug: "dsa",
    name: "Data Structures & Algorithms",
    topic: "Problem Solving",
    tagline: "Algorithmic libraries, competitive utilities, and visualizations.",
    technologies: ["C++", "Python", "Java"],
  },
  {
    slug: "web-dev",
    name: "Web Development",
    topic: "Full-Stack Web",
    tagline: "Accessible web apps, APIs, and modern developer tooling.",
    technologies: ["TypeScript", "Next.js", "React"],
  },
  {
    slug: "js-ts",
    name: "JavaScript & TypeScript",
    topic: "Language & Tooling",
    tagline: "Packages, type definitions, runtimes, and frontend libraries.",
    technologies: ["TypeScript", "JavaScript", "Node.js"],
  },
  {
    slug: "cpp",
    name: "C & C++",
    topic: "Systems & Performance",
    tagline: "Compilers, engines, embedded systems, and core libraries.",
    technologies: ["C++", "C", "CMake"],
  },
  {
    slug: "java",
    name: "Java",
    topic: "Enterprise & JVM",
    tagline: "JVM frameworks, build tools, and backend ecosystems.",
    technologies: ["Java", "Spring", "Maven"],
  },
  {
    slug: "cybersecurity",
    name: "Cybersecurity",
    topic: "Security & Privacy",
    tagline: "Static analysis, AppSec scanners, and defensive tooling.",
    technologies: ["Python", "Go", "Linux"],
  },
  {
    slug: "data-science",
    name: "Data Science",
    topic: "Analytics & Data",
    tagline: "Dataframes, visualization notebooks, and reproducible pipelines.",
    technologies: ["Python", "SQL", "pandas"],
  },
  {
    slug: "cloud-devops",
    name: "Cloud & DevOps",
    topic: "Infrastructure",
    tagline: "Containers, CI/CD workflows, observability, and Kubernetes.",
    technologies: ["Docker", "Go", "YAML"],
  },
  {
    slug: "mobile",
    name: "Android & Mobile",
    topic: "Mobile Apps",
    tagline: "Kotlin, React Native, Flutter, and cross-platform OSS.",
    technologies: ["Kotlin", "TypeScript", "Flutter"],
  },
  {
    slug: "game-dev",
    name: "Game Development",
    topic: "Engines & Graphics",
    tagline: "Godot, physics utilities, shaders, and indie OSS tools.",
    technologies: ["C++", "GDScript", "C#"],
  },
  {
    slug: "ui-ux",
    name: "UI/UX & Design",
    topic: "Design Systems",
    tagline: "Component libraries, accessibility audits, and design tokens.",
    technologies: ["CSS", "Figma", "ARIA"],
  },
  {
    slug: "open-source-beginners",
    name: "Open-Source Beginners",
    topic: "First Contributions",
    tagline: "Welcoming peer support for your first fork, branch, and PR.",
    technologies: ["Git & GitHub", "Markdown", "Docs"],
  },
] as const;

export interface StarterRecommendationSet {
  communities: Array<{
    slug: string;
    name: string;
    topic: string;
    tagline: string;
    matchReason: string;
  }>;
  repositories: Array<{
    fullName: string;
    language: string;
    summary: string;
    matchReason: string;
  }>;
  learningResources: Array<{
    title: string;
    provider: string;
    focus: string;
    url: string;
  }>;
  contributors: Array<{
    name: string;
    role: string;
    skills: string[];
    mergedPrs: number;
  }>;
}

export function buildPersonalizedRecommendations(input: {
  skills: string[];
  interests: string[];
  experienceLevel: string;
}): StarterRecommendationSet {
  const normalizedSkills = new Set(input.skills.map((s) => s.toLowerCase()));
  const normalizedInterests = new Set(input.interests.map((i) => i.toLowerCase()));

  const scoredCommunities = INTEREST_AREAS.map((c) => {
    let score = 0;
    if (normalizedInterests.has(c.name.toLowerCase()) || normalizedInterests.has(c.slug)) {
      score += 3;
    }
    const techMatches = c.technologies.filter((t) => normalizedSkills.has(t.toLowerCase()));
    score += techMatches.length * 2;
    if (input.experienceLevel === "BEGINNER" && c.slug === "open-source-beginners") {
      score += 3;
    }

    const matchReason =
      techMatches.length > 0
        ? `Matches your ${techMatches.join(", ")} skills`
        : normalizedInterests.has(c.name.toLowerCase())
          ? `Aligned with your ${c.name} interest`
          : "Active community welcoming collaborators";

    return { ...c, score, matchReason };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ slug, name, topic, tagline, matchReason }) => ({
      slug,
      name,
      topic,
      tagline,
      matchReason,
    }));

  const repoCatalog = [
    {
      fullName: "fastapi/fastapi",
      language: "Python",
      summary: "Modern, fast web framework for building APIs with Python type hints.",
      tags: ["python", "web development", "fastapi"],
    },
    {
      fullName: "vercel/next.js",
      language: "TypeScript",
      summary: "The React Framework for the Web with strong contributor documentation.",
      tags: ["typescript", "javascript", "next.js", "react", "web development"],
    },
    {
      fullName: "scikit-learn/scikit-learn",
      language: "Python",
      summary: "Machine learning in Python with well-labeled beginner & doc issues.",
      tags: ["python", "ai & ml", "data science"],
    },
    {
      fullName: "firstcontributions/first-contributions",
      language: "Git & GitHub",
      summary: "Hands-on sandbox for practicing your first fork, branch, and pull request.",
      tags: ["open-source beginners", "git & github"],
    },
    {
      fullName: "godotengine/godot",
      language: "C++",
      summary: "Multi-platform 2D and 3D open-source game engine.",
      tags: ["c++", "c", "game development"],
    },
    {
      fullName: "owasp/owasp-mastg",
      language: "Cybersecurity",
      summary: "Mobile Application Security Testing Guide and verification checklists.",
      tags: ["cybersecurity", "android & mobile"],
    },
  ];

  const repositories = repoCatalog
    .map((repo) => {
      const hits = repo.tags.filter(
        (t) => normalizedSkills.has(t) || normalizedInterests.has(t)
      );
      return {
        fullName: repo.fullName,
        language: repo.language,
        summary: repo.summary,
        score: hits.length,
        matchReason:
          hits.length > 0
            ? `Matches ${hits.slice(0, 2).join(" & ")}`
            : "Curated starter repository",
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ fullName, language, summary, matchReason }) => ({
      fullName,
      language,
      summary,
      matchReason,
    }));

  const learningResources = [
    {
      title: "Learn Python",
      provider: "Boot.dev",
      focus: "Foundational syntax, data structures, and clean scripts",
      url: "https://www.boot.dev/courses/learn-code-python",
    },
    {
      title: "Learn Git",
      provider: "Boot.dev",
      focus: "Branching, rebasing, and collaborative PR workflows",
      url: "https://www.boot.dev/courses/learn-git",
    },
    {
      title: "Learn HTTP Clients in TypeScript",
      provider: "Boot.dev",
      focus: "REST APIs, async requests, and JSON contracts",
      url: "https://www.boot.dev/courses/learn-http-clients-typescript",
    },
  ];

  const contributors = [
    {
      name: "Maya Lin",
      role: "Community Mentor · Python & AI",
      skills: ["Python", "PyTorch", "pytest"],
      mergedPrs: 19,
    },
    {
      name: "Arjun Rao",
      role: "Web & Docs Maintainer",
      skills: ["TypeScript", "Next.js", "Accessibility"],
      mergedPrs: 14,
    },
    {
      name: "Sofia Alvarez",
      role: "First-Timer Guide",
      skills: ["Git & GitHub", "DSA", "C++"],
      mergedPrs: 9,
    },
  ];

  return {
    communities: scoredCommunities,
    repositories,
    learningResources,
    contributors,
  };
}
