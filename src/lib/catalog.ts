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
}

const REPO_CATALOG = [
  {
    fullName: "fastapi/fastapi",
    language: "Python",
    summary: "Modern, fast web framework for building APIs with Python type hints.",
    tags: ["python", "fastapi", "web development", "sql"],
  },
  {
    fullName: "pallets/flask",
    language: "Python",
    summary: "Lightweight WSGI web application framework in Python with clean docs.",
    tags: ["python", "web development"],
  },
  {
    fullName: "pytest-dev/pytest",
    language: "Python",
    summary: "Python testing framework that helps you write small, readable tests.",
    tags: ["python", "open-source beginners"],
  },
  {
    fullName: "scikit-learn/scikit-learn",
    language: "Python",
    summary: "Machine learning in Python with well-labeled beginner & doc issues.",
    tags: ["python", "ai & ml", "data science", "pytorch"],
  },
  {
    fullName: "TheAlgorithms/Python",
    language: "Python",
    summary: "Clean algorithm and data structure implementations in Python.",
    tags: ["python", "data structures & algorithms", "dsa"],
  },
  {
    fullName: "vercel/next.js",
    language: "TypeScript",
    summary: "The React Framework for the Web with strong contributor documentation.",
    tags: ["typescript", "javascript", "next.js", "react", "web development"],
  },
  {
    fullName: "colinhacks/zod",
    language: "TypeScript",
    summary: "TypeScript-first schema declaration and validation library.",
    tags: ["typescript", "javascript", "javascript & typescript", "node.js"],
  },
  {
    fullName: "shadcn-ui/ui",
    language: "TypeScript",
    summary: "Accessible, customizable React & Tailwind component primitives.",
    tags: ["typescript", "react", "ui/ux & design", "web development"],
  },
  {
    fullName: "TheAlgorithms/C-Plus-Plus",
    language: "C++",
    summary: "Open-source collection of algorithms and data structures in C++.",
    tags: ["c++", "c", "c & c++", "data structures & algorithms", "dsa"],
  },
  {
    fullName: "godotengine/godot",
    language: "C++",
    summary: "Multi-platform 2D and 3D open-source game engine.",
    tags: ["c++", "c", "c & c++", "game development"],
  },
  {
    fullName: "spring-projects/spring-boot",
    language: "Java",
    summary: "Production-grade Spring applications and starters in Java.",
    tags: ["java"],
  },
  {
    fullName: "cli/cli",
    language: "Go",
    summary: "GitHub's official command-line tool written in Go.",
    tags: ["go", "cloud & devops", "git & github"],
  },
  {
    fullName: "docker/compose",
    language: "Go",
    summary: "Define and run multi-container applications with Docker.",
    tags: ["docker", "go", "cloud & devops"],
  },
  {
    fullName: "tauri-apps/tauri",
    language: "Rust",
    summary: "Build smaller, faster, and more secure desktop apps with Rust + web UI.",
    tags: ["rust", "cybersecurity"],
  },
  {
    fullName: "owasp/owasp-mastg",
    language: "Cybersecurity",
    summary: "Mobile Application Security Testing Guide and verification checklists.",
    tags: ["cybersecurity", "android & mobile"],
  },
  {
    fullName: "firstcontributions/first-contributions",
    language: "Git & GitHub",
    summary: "Hands-on sandbox for practicing your first fork, branch, and pull request.",
    tags: ["open-source beginners", "git & github"],
  },
];

const BOOTDEV_STARTER_CATALOG = [
  {
    title: "Learn Code in Python",
    provider: "Boot.dev",
    focus: "Foundational Python syntax, data structures, and clean scripts",
    url: "https://www.boot.dev/courses/learn-code-python",
    tags: ["python", "ai & ml", "data science", "fastapi", "pytorch"],
  },
  {
    title: "Learn Object Oriented Programming in Python",
    provider: "Boot.dev",
    focus: "Classes, encapsulation, and modular Python design",
    url: "https://www.boot.dev/courses/learn-object-oriented-programming-python",
    tags: ["python", "ai & ml", "fastapi"],
  },
  {
    title: "Learn Data Structures and Algorithms",
    provider: "Boot.dev",
    focus: "Trees, graphs, hash maps, and Big-O performance reasoning",
    url: "https://www.boot.dev/courses/learn-data-structures-and-algorithms-python",
    tags: ["data structures & algorithms", "dsa", "c++", "c", "java", "python"],
  },
  {
    title: "Learn HTTP Clients in TypeScript",
    provider: "Boot.dev",
    focus: "REST APIs, async requests, and typed JSON contracts",
    url: "https://www.boot.dev/courses/learn-http-clients-typescript",
    tags: ["typescript", "javascript", "javascript & typescript", "react", "next.js", "node.js", "web development"],
  },
  {
    title: "Learn HTTP Clients in Go",
    provider: "Boot.dev",
    focus: "Networking, JSON decoding, and concurrent HTTP in Go",
    url: "https://www.boot.dev/courses/learn-http-clients-go",
    tags: ["go", "cloud & devops"],
  },
  {
    title: "Learn SQL",
    provider: "Boot.dev",
    focus: "Relational schemas, joins, and query optimization",
    url: "https://www.boot.dev/courses/learn-sql",
    tags: ["sql", "data science", "web development", "fastapi", "node.js", "java"],
  },
  {
    title: "Learn Docker",
    provider: "Boot.dev",
    focus: "Containers, images, and reproducible dev setups",
    url: "https://www.boot.dev/courses/learn-docker",
    tags: ["docker", "cloud & devops"],
  },
  {
    title: "Learn Memory Management in C",
    provider: "Boot.dev",
    focus: "Pointers, stack/heap allocation, and low-level debugging",
    url: "https://www.boot.dev/courses/learn-memory-management-c",
    tags: ["c", "c++", "c & c++", "game development", "rust"],
  },
  {
    title: "Learn Cryptography in Python",
    provider: "Boot.dev",
    focus: "Hashing, encryption primitives, and verification fundamentals",
    url: "https://www.boot.dev/courses/learn-cryptography-python",
    tags: ["cybersecurity"],
  },
  {
    title: "Learn Git",
    provider: "Boot.dev",
    focus: "Branching, rebasing, and collaborative PR workflows",
    url: "https://www.boot.dev/courses/learn-git",
    tags: ["git & github", "open-source beginners"],
  },
];

export function buildPersonalizedRecommendations(input: {
  skills: string[];
  interests: string[];
  experienceLevel: string;
}): StarterRecommendationSet {
  const normalizedSkills = new Set(input.skills.map((s) => s.toLowerCase()));
  const normalizedInterests = new Set(input.interests.map((i) => i.toLowerCase()));
  const combined = new Set([...normalizedSkills, ...normalizedInterests]);

  const scoredCommunities = INTEREST_AREAS.map((c) => {
    let score = 0;
    if (
      normalizedInterests.has(c.name.toLowerCase()) ||
      normalizedInterests.has(c.slug)
    ) {
      score += 3;
    }
    const techMatches = c.technologies.filter((t) =>
      normalizedSkills.has(t.toLowerCase())
    );
    score += techMatches.length * 2;
    if (input.experienceLevel === "BEGINNER" && c.slug === "open-source-beginners") {
      score += 2;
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

  const scoredRepos = REPO_CATALOG.map((repo) => {
    const hits = repo.tags.filter((t) => combined.has(t));
    const langDirect = normalizedSkills.has(repo.language.toLowerCase()) ? 2 : 0;
    return {
      ...repo,
      score: hits.length * 2 + langDirect,
      hits,
    };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  const chosenRepos = (
    scoredRepos.length > 0
      ? scoredRepos
      : REPO_CATALOG.filter((r) => r.fullName === "firstcontributions/first-contributions").map(
          (r) => ({ ...r, score: 1, hits: ["open-source"] })
        )
  )
    .slice(0, 3)
    .map(({ fullName, language, summary, hits }) => ({
      fullName,
      language,
      summary,
      matchReason:
        hits.length > 0
          ? `Matches your stack (${hits.slice(0, 2).join(", ")})`
          : "Starter repository",
    }));

  const scoredLearning = BOOTDEV_STARTER_CATALOG.map((course) => {
    const hits = course.tags.filter((t) => combined.has(t));
    return { ...course, score: hits.length };
  })
    .sort((a, b) => b.score - a.score);

  const matchedLearning = scoredLearning
    .filter((c) => c.score > 0)
    .slice(0, 3);

  // Always include Learn Git as a universal workflow staple if fewer than 3 matched
  if (matchedLearning.length < 3) {
    const gitCourse = BOOTDEV_STARTER_CATALOG.find((c) => c.title === "Learn Git");
    if (gitCourse && !matchedLearning.some((m) => m.title === gitCourse.title)) {
      matchedLearning.push({ ...gitCourse, score: 1 });
    }
  }

  const learningResources = matchedLearning
    .slice(0, 3)
    .map(({ title, provider, focus, url }) => ({
      title,
      provider,
      focus,
      url,
    }));

  return {
    communities: scoredCommunities,
    repositories: chosenRepos,
    learningResources,
  };
}
