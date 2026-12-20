// All portfolio content lives here. Edit this file to update the world.

export const profile = {
  name: 'Uttam Gohil',
  first: 'Uttam',
  role: 'Software Engineer @ SilverTouch Technologies',
  tagline: 'I like owning a feature end to end — from the PostgreSQL schema to the Next.js screen to the Kubernetes deployment.',
  location: 'Ahmedabad, Gujarat, India',
  email: 'uttamgohil.dev@gmail.com',
  phone: '+91 63540 25414',
  github: 'https://github.com/ItsJupiter000',
  githubUser: 'ItsJupiter000',
  linkedin: 'https://www.linkedin.com/in/uttamgohil',
  x: 'https://x.com/its__jupiter000',
  instagram: 'https://www.instagram.com/uttam.gohil75',
  website: 'https://uttamgohil.netlify.app',
  resume: 'https://uttamgohil.netlify.app/assets/Uttam_Gohil_Resume.pdf',
};

export const heroStats = [
  { value: '50,000+', label: 'properties managed' },
  { value: '2,500+', label: 'real-time users' },
  { value: '45→78%', label: 'test coverage' },
  { value: '8.70', label: 'CGPA' },
];

export type Highlight = { label: string; value: string };

export type Entry = {
  title: string;
  org: string;
  period: string;
  link?: string;
  points: string[];
};

export type Place = {
  id: string;
  name: string; // short place name shown on the map (the city)
  sub: string; // second line under the name: the institution or company
  city: string;
  lon: number;
  lat: number;
  year: string;
  kind: 'Education' | 'Work' | 'Project' | 'Remote';
  headline: string;
  intro: string;
  color: string;
  highlights: Highlight[];
  entries: Entry[];
  skills: string[];
};

/** Checkpoints of the journey, in order. */
export const stops: Place[] = [
  {
    id: 'una',
    name: 'Una',
    sub: 'Shri Swaminarayan School',
    city: 'Una, Gujarat',
    lon: 71.04,
    lat: 20.82,
    year: '2019',
    kind: 'Education',
    headline: 'Shri Swaminarayan School',
    intro: 'Where it all started — a small coastal town in Saurashtra.',
    color: '#ffb547',
    highlights: [{ label: 'Secondary (SSC)', value: '90.00%' }],
    entries: [{ title: 'Secondary Education (SSC)', org: 'Shri Swaminarayan School, Una', period: '2019', points: ['Completed secondary school with 90.00%.'] }],
    skills: [],
  },
  {
    id: 'junagadh',
    name: 'Junagadh',
    sub: 'Sorath International School',
    city: 'Junagadh, Gujarat',
    lon: 70.46,
    lat: 21.52,
    year: '2021',
    kind: 'Education',
    headline: 'Sorath International School',
    intro: 'Higher secondary in the science stream',
    color: '#ff8a5b',
    highlights: [{ label: 'Higher Secondary (HSC)', value: '91.53%' }],
    entries: [{ title: 'Higher Secondary (Science)', org: 'Sorath International School, Junagadh', period: '2021', points: ['Completed higher secondary with 91.53% and chose computer engineering next.'] }],
    skills: [],
  },
  {
    id: 'rajkot',
    name: 'Rajkot',
    sub: 'Gujarat Technological University',
    city: 'Rajkot, Gujarat',
    lon: 70.8,
    lat: 22.3,
    year: '2021 – 2025',
    kind: 'Education',
    headline: 'B.E. Computer Engineering',
    intro: 'Four years at Government Engineering College, Rajkot (GTU) — plus the first real-world engineering work.',
    color: '#5b8cff',
    highlights: [
      { label: 'CGPA', value: '8.70' },
      { label: 'Website load speed', value: '+25%' },
      { label: 'Bot efficiency', value: '+20%' },
    ],
    entries: [
      {
        title: 'B.E. Computer Engineering',
        org: 'Gujarat Technological University · GEC Rajkot',
        period: '2021 – 2025',
        link: 'https://gecrajkot.ac.in/',
        points: ['Graduated with a CGPA of 8.70.', 'Coursework: DSA, Algorithm Design, OOP, DBMS, Operating Systems, Computer Networks, Compiler Design, Information Security, AI and ML.'],
      },
      {
        title: 'Tech Team · Official Institute Website',
        org: 'GEC Rajkot',
        period: 'May 2023 – May 2024',
        link: 'https://gecrajkot.ac.in/',
        points: ['Maintained the official institute website and improved page load speed by 25%.'],
      },
      {
        title: 'Backend Developer Intern',
        org: 'Creative Infoway',
        period: 'Jun 2024 – Jul 2024',
        link: 'https://creativeinfoway.com',
        points: ['Built backend features for an expense-tracking bot, improving efficiency by 20%.'],
      },
    ],
    skills: ['Data Structures & Algorithms', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks', 'Python', 'AI / ML', 'Web performance', 'Backend APIs'],
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    sub: 'SilverTouch Technologies',
    city: 'Ahmedabad, Gujarat',
    lon: 72.57,
    lat: 23.02,
    year: '2025 – Present',
    kind: 'Work',
    headline: 'Software Engineer · SilverTouch Technologies',
    intro: 'Home base. Shipping production microservices, APIs and data pipelines for an enterprise property-management platform.',
    color: '#2ee6a6',
    highlights: [
      { label: 'Properties managed', value: '50,000+' },
      { label: 'Real-time users', value: '2,500+' },
      { label: 'Test coverage', value: '45% → 78%' },
      { label: 'CI/CD stages', value: '7' },
    ],
    entries: [
      {
        title: 'Software Engineer',
        org: 'SilverTouch Technologies Pvt. Ltd.',
        period: 'Jul 2025 – Present',
        link: 'https://www.silvertouch.com/',
        points: [
          'Property management modules (Next.js, PostgreSQL, Hasura GraphQL) for 50,000+ properties, with rent scheduling, dynamic GST and penalties.',
          'Configurable workflow engine with L1–L3 approvals and full audit trails; migrated key features from a monolith to .NET microservices.',
          'User management with post/role switching and Keycloak RBAC for 2,500+ real-time users.',
          'Payment gateway with automated receipts and real-time Odoo accounting sync, plus retry and reconciliation.',
          'Apache Superset dashboard on a warehouse fed by Apache Airflow ETL, with Fleet Agent + Kibana for logs and metrics.',
          '7-stage GitLab CI/CD pipeline: SonarQube, build, ArgoCD sync, cluster verification, regression tests, cleanup.',
        ],
      },
      {
        title: 'Software Engineer Trainee',
        org: 'SilverTouch Technologies Pvt. Ltd.',
        period: 'Jan 2025 – Jun 2025',
        link: 'https://www.silvertouch.com/',
        points: ['Keycloak SSO for MyGov Maharashtra and IRFC HRMS — sessions and role mapping.', 'Raised test coverage from 45% to 78% with JUnit and NUnit, catching 15+ critical bugs before production.'],
      },
      {
        title: 'Side project · Cloud-Native Deployment Pipeline',
        org: 'Personal project',
        period: 'GitHub',
        link: 'https://github.com/ItsJupiter000',
        points: [
          'Next.js app with a multi-stage Docker build, deployed to Kubernetes (Minikube) with Helm.',
          'GitOps with ArgoCD and GitHub Actions; Argo Rollouts for zero-downtime blue-green releases.',
          'HPA autoscaling and NGINX Ingress rate limiting; Elasticsearch + Kibana logging; Prometheus + Grafana monitoring.',
        ],
      },
    ],
    skills: ['Next.js', 'TypeScript', 'PostgreSQL', 'Hasura GraphQL', '.NET Web APIs', 'Microservices', 'Keycloak', 'Odoo', 'Apache Airflow', 'Apache Superset', 'Kibana', 'GitLab CI/CD', 'SonarQube', 'ArgoCD', 'Docker', 'Kubernetes', 'Helm', 'JUnit', 'NUnit'],
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    sub: 'Indian Navy · INS Angre',
    city: 'Mumbai, Maharashtra',
    lon: 72.89, // nearest solid land on the simplified coastline (INS Angre is at 72.84, 18.93)
    lat: 19.07,
    year: 'Indian Navy',
    kind: 'Project',
    headline: 'Indian Navy · Internal Project',
    intro: 'An internal application for the Indian Navy (Indian Armed Forces), delivered at INS Angre, Mumbai.',
    color: '#4fc3f7',
    highlights: [
      { label: 'Client', value: 'Indian Navy' },
      { label: 'Location', value: 'INS Angre' },
      { label: 'Deployment', value: 'Kubernetes' },
    ],
    entries: [
      {
        title: 'Internal Project · Indian Navy',
        org: 'INS Angre, Mumbai',
        period: 'Indian Armed Forces',
        points: [
          'Built an internal application with ASP.NET Core MVC and Web APIs.',
          'PostgreSQL as the data store.',
          'Containerised with Docker and deployed on Kubernetes.',
        ],
      },
    ],
    skills: ['.NET Core MVC', 'ASP.NET Web APIs', 'PostgreSQL', 'Docker', 'Kubernetes'],
  },
];

/**
 * On the map like every other city, but not part of the trip: the internship was
 * fully remote, with a team in Noida (Delhi NCR).
 */
export const remote: Place = {
  id: 'delhi',
  name: 'Delhi',
  sub: 'Dehix · Remote internship',
  city: 'Noida · Delhi NCR',
  lon: 77.25,
  lat: 28.6,
  year: 'Jul – Dec 2024',
  kind: 'Remote',
  headline: 'Full Stack Intern · Dehix',
  intro: 'A remote internship with Dehix, a decentralized hiring platform with a team in Noida (Delhi NCR). I worked from home, so Delhi sits on the map but is not a stop on the trip.',
  color: '#c46bff',
  highlights: [
    { label: 'Server load', value: '−40%' },
    { label: 'Uploads', value: 'S3 presigned' },
    { label: 'Mode', value: 'Remote' },
  ],
  entries: [
    {
      title: 'Full Stack Intern (Remote)',
      org: 'Dehix — Decentralized Hiring Platform',
      period: 'Jul 2024 – Dec 2024',
      link: 'https://www.dehix.org',
      points: [
        'REST APIs for product features, referral tracking and interview scheduling.',
        'Google Calendar API integration to create interview meetings automatically.',
        'Secure file uploads to AWS S3 with presigned URLs, cutting server load by 40%.',
      ],
    },
  ],
  skills: ['Node.js', 'Express.js', 'TypeScript', 'REST APIs', 'AWS S3', 'Google Calendar API'],
};

export const allPlaces: Place[] = [...stops, remote];

export const productionWork = [
  { title: 'Property Management Modules', text: '50,000+ properties · rent scheduling with dynamic GST and penalties', tech: 'Next.js · PostgreSQL · Hasura GraphQL' },
  { title: 'Configurable Workflow Engine', text: 'L1–L3 approvals with full audit trails; monolith → .NET microservices', tech: '.NET Web APIs · PostgreSQL' },
  { title: 'User Management & RBAC', text: 'Post/role switching, Keycloak RBAC for 2,500+ real-time users', tech: 'Keycloak' },
  { title: 'Payments & Accounting Sync', text: 'Gateway, automated receipts, real-time Odoo sync with retry and reconciliation', tech: '.NET · Odoo' },
  { title: 'Analytics Dashboard & ETL', text: 'Superset on a warehouse fed by Airflow ETL; Fleet Agent + Kibana', tech: 'Airflow · Superset · Kibana' },
  { title: '7-Stage GitLab CI/CD', text: 'SonarQube → build → ArgoCD sync → cluster verify → regression → cleanup', tech: 'GitLab CI · SonarQube · ArgoCD · Docker' },
  { title: 'Indian Navy · Internal Project', text: 'Internal application delivered at INS Angre, Mumbai', tech: '.NET Core MVC · Web APIs · PostgreSQL · Docker · Kubernetes' },
];

export const project = {
  title: 'Cloud-Native Deployment Pipeline',
  link: 'https://github.com/ItsJupiter000',
  points: stops[3].entries[2].points,
  tech: ['Next.js', 'Docker', 'Kubernetes', 'Helm', 'ArgoCD', 'Argo Rollouts', 'GitHub Actions', 'NGINX Ingress', 'HPA', 'Prometheus', 'Grafana', 'ELK'],
};

export const skillGroups: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'SQL'] },
  { group: 'Frameworks', items: ['Next.js', 'Node.js', 'Express.js', '.NET / ASP.NET Core'] },
  { group: 'Databases', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'CouchDB'] },
  { group: 'Cloud & DevOps', items: ['Docker', 'Kubernetes', 'Helm', 'ArgoCD', 'AWS (S3, EC2)', 'GitLab CI/CD', 'Prometheus / Grafana', 'ELK'] },
  { group: 'Platforms', items: ['Hasura GraphQL', 'Keycloak', 'Apache Airflow', 'Apache Superset', 'SonarQube', 'Odoo', 'JUnit', 'NUnit'] },
];

export const education = [
  { title: 'B.E. Computer Engineering', org: 'GTU · GEC Rajkot', period: '2021 – 2025', score: 'CGPA 8.70' },
  { title: 'Higher Secondary', org: 'Sorath International School, Junagadh', period: '2021', score: '91.53%' },
  { title: 'Secondary', org: 'Shri Swaminarayan School, Una', period: '2019', score: '90.00%' },
];

/**
 * Ahmedabad's startup and tech community: places on the map beside the work stop.
 * They add context to the city and open a short note when clicked.
 */
export type Spot = { id: string; name: string; sub: string; icon: string; color: string; text: string[]; link?: string };
export const communitySpots: Spot[] = [
  {
    id: 'ihub',
    name: 'iHub Gujarat',
    sub: 'Startup & innovation hub',
    icon: '🚀',
    color: '#f472b6',
    text: [
      "Gujarat's student startup and innovation hub (SSIP), at the KCG campus in Navrangpura.",
      'I go to startup and tech events here, such as Ahmedabad Startup Day, which iHub co-hosts with eChai.',
    ],
    link: 'https://ihubgujarat.in',
  },
  {
    id: 'echai',
    name: 'eChai Meetups',
    sub: 'Startup community',
    icon: '☕',
    color: '#fbbf24',
    text: [
      "eChai Ventures runs Ahmedabad's long-running startup community meetups: founder talks, demo days, growth meetups and community socials.",
      'I am part of this community and attend its events to meet founders and builders.',
    ],
    link: 'https://echai.ventures/cities/ahmedabad/events',
  },
  {
    id: 'tech-events',
    name: 'Tech Events',
    sub: 'Meetups & talks',
    icon: '🎤',
    color: '#60a5fa',
    text: [
      'Developer meetups and tech talks around Ahmedabad.',
      'I go to learn from other engineers, from cloud-native and DevOps to web and AI.',
    ],
  },
];
