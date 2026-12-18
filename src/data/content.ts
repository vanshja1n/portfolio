import bigGuyStudioImg from '../assets/images/bigguystudio.png';
import macpromptImg from '../assets/images/macprompt.webp';
import mock05 from '../assets/images/mock05.webp';
import mock06 from '../assets/images/mock06.webp';
import mock10 from '../assets/images/mock10.webp';
import profileImg from '../assets/images/profile.webp';

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  tagline: string;
  image?: string;
  figureCaption?: string;
  description: string;
  stack: string[];
  tech: string[];
  type: string;
  year: string;
  link: string;
  live: string;
  github?: string;
  links: ProjectLink[];
  featured: boolean;
}

export const PROFILE_IMAGE = profileImg;

export const site = {
  name: 'Vansh Jain',
  role: 'Student • Developer',
  tagline:
    'I build thoughtful digital products and trade the markets intraday, combining clean engineering, analytical thinking, and a curiosity for how technology and markets intersect.',
  availability: 'Available for software engineering internships • full-stack roles',
  github: 'https://github.com/vanshja1n/',
  linkedin: 'https://www.linkedin.com/in/thisisvanshjain/',
  email: 'vj8067202@gmail.com',
  location: 'India • Remote / Hybrid',
  blog: 'https://vanshjain.rf.gd/blog/',
  profileImage: PROFILE_IMAGE,
};

export const about = {
  headline: 'Designing calm digital products that feel premium, intuitive, and fast.',
  paragraphs: [
    'I’m a developer who turns product ideas into responsive, accessible web experiences, blending modern React interfaces, thoughtful UX, and robust full-stack implementation. I’m also passionate about financial markets and intraday trading, where I apply the same analytical and systematic mindset.',
    'My focus is building products that feel effortless to use, from the first interaction to deployment.',
  ],
};

export const stats = [
  { value: 'Full-Stack', label: 'Architecture' },
  { value: 'Product', label: 'Mindset' },
  { value: 'Performance', label: 'First' },
];

export const projects: ProjectItem[] = [
  {
    id: 'macprompt',
    number: '01',
    title: 'MACPROMPT',
    tagline: 'Your words. Right where you look.',
    image: macpromptImg,
    figureCaption: 'Notch Teleprompter HUD',
    description:
      'A native macOS teleprompter engineered to sit cleanly inside the MacBook notch. Powered by real-time Speech Recognition, it paces and scrolls your script automatically as you talk—while staying completely invisible to screen recordings, meetings, and interviews.',
    stack: ['Swift', 'SwiftUI', 'macOS', 'Speech Recognition'],
    tech: ['Swift', 'SwiftUI', 'macOS', 'Speech Recognition'],
    type: 'MACOS APP',
    year: '2026',
    link: 'https://macprompt.vercel.app/',
    live: 'https://macprompt.vercel.app/',
    links: [{ label: 'GET MACPROMPT — ₹299 →', href: 'https://macprompt.vercel.app/' }],
    featured: true,
  },
  {
    id: 'big-guy-studio',
    number: '02',
    title: 'BIG GUY STUDIO',
    tagline: 'SMALL TEAM. BIG GAMES.',
    image: bigGuyStudioImg,
    figureCaption: 'Arcade Showcase',
    description:
      'An independent web game studio crafting fast, expressive arcade experiences from scratch. Featuring flagship titles Tapri Chalo! and Cookie Dunk!, every game is built with custom canvas loops, snappy physics, and responsive controls across desktop and mobile.',
    stack: ['TypeScript', 'HTML5 Canvas', 'Game Physics', 'Responsive UI'],
    tech: ['TypeScript', 'HTML5 Canvas', 'Game Physics', 'Responsive UI'],
    type: 'GAME STUDIO',
    year: '2026',
    link: 'https://bigguystudio.pages.dev/',
    live: 'https://bigguystudio.pages.dev/',
    links: [{ label: 'VISIT STUDIO →', href: 'https://bigguystudio.pages.dev/' }],
    featured: true,
  },
  {
    id: 'trading-pipeline',
    number: '03',
    title: 'Trading Pipeline',
    tagline: 'Research. Test. Refine.',
    image: mock05,
    figureCaption: 'Project Preview',
    description:
      'A modular quantitative trading platform for Indian markets that combines NSE data, systematic strategies, backtesting, risk management, portfolio analytics, and interactive research into one workflow.',
    stack: ['Python', 'Pandas', 'NumPy', 'Streamlit', 'NSE Data', 'Backtesting', 'Quantitative Research'],
    tech: ['Python', 'Pandas', 'NumPy', 'Streamlit', 'NSE Data', 'Backtesting', 'Quantitative Research'],
    type: 'Platform',
    year: '2024',
    link: 'https://github.com/vanshja1n/trading-pipeline',
    live: 'https://github.com/vanshja1n/trading-pipeline',
    github: 'https://github.com/vanshja1n/trading-pipeline',
    links: [{ label: 'GITHUB →', href: 'https://github.com/vanshja1n/trading-pipeline' }],
    featured: false,
  },
  {
    id: 'bamzo',
    number: '04',
    title: 'BAMZO',
    tagline: 'A modern online gaming platform with 500+ users worldwide.',
    image: mock06,
    figureCaption: 'Project Preview',
    description:
      'BAMZO is a modern online gaming platform with 450+ free browser games and 500+ users worldwide. Play instantly without downloads across action, puzzle, strategy, racing, sports, casual and more.',
    stack: ['HTML', 'CSS', 'JavaScript', 'Game Portal', 'Responsive UI'],
    tech: ['HTML', 'CSS', 'JavaScript', 'Game Embeds', 'Vercel'],
    type: 'Simulation',
    year: '2024',
    link: 'https://bamzo.vercel.app/',
    live: 'https://bamzo.vercel.app/',
    github: 'https://github.com/vanshja1n/BAMZO',
    links: [
      { label: 'LIVE WEBSITE →', href: 'https://bamzo.vercel.app/' },
      { label: 'GITHUB →', href: 'https://github.com/vanshja1n/BAMZO' },
    ],
    featured: true,
  },
  {
    id: 'invoice',
    number: '05',
    title: 'INVOICEHUB',
    tagline: 'Modern invoicing. Smarter inventory. Built for growing businesses.',
    image: mock10,
    figureCaption: 'Project Preview',
    description:
      'A full-stack SaaS platform with secure cloud sync, inventory tracking, customer management, analytics, and professional PDF invoice generation.',
    stack: ['Node.js', 'Express', 'MongoDB', 'React', 'Tailwind CSS'],
    tech: ['Node.js', 'Express', 'MongoDB', 'React', 'Tailwind CSS'],
    type: 'Application',
    year: '2024',
    link: 'https://react-invoice-vj.vercel.app/',
    live: 'https://react-invoice-vj.vercel.app/',
    github: 'https://github.com/vanshja1n/react-invoice-vj',
    links: [
      { label: 'LIVE WEBSITE →', href: 'https://react-invoice-vj.vercel.app/' },
      { label: 'GITHUB →', href: 'https://github.com/vanshja1n/react-invoice-vj' },
    ],
    featured: false,
  },
];

export interface SkillEntry {
  name: string;
  tag: string;
}

export interface SkillGroup {
  number: string;
  title: string;
  description: string;
  items: SkillEntry[];
}

export const skillGroups: SkillGroup[] = [
  {
    number: '01',
    title: 'Frontend & UI Architecture',
    description:
      'Crafting responsive, accessible interfaces with React, TypeScript, and modern styling.',
    items: [
      { name: 'REACT', tag: 'FIG. 01, 06' },
      { name: 'TYPESCRIPT', tag: 'FIG. 01, 03' },
      { name: 'JAVASCRIPT & HTML5', tag: 'FIG. 03, 05' },
      { name: 'TAILWIND CSS & SCSS', tag: 'FIG. 01, 06' },
      { name: 'RESPONSIVE UI', tag: 'FIG. 03, 05' },
    ],
  },
  {
    number: '02',
    title: 'Backend & Web Platforms',
    description:
      'Building full-stack SaaS platforms, APIs, cloud-synced databases, and browser portals.',
    items: [
      { name: 'NODE.JS & EXPRESS', tag: 'FIG. 06 · INVOICEHUB' },
      { name: 'MONGODB', tag: 'FIG. 06 · DATABASE' },
      { name: 'VITE & BUNDLING', tag: 'FIG. 01 · LIVE' },
      { name: 'GAME EMBEDS & PORTAL', tag: 'FIG. 05 · BAMZO' },
      { name: 'VERCEL DEPLOYMENT', tag: 'FIG. 02, 05, 06' },
    ],
  },
  {
    number: '03',
    title: 'Native, 3D & Graphics',
    description:
      'Engineering native macOS apps, WebGL graphics, real-time audio, and arcade game loops.',
    items: [
      { name: 'SWIFT & SWIFTUI', tag: 'FIG. 02 · MACPROMPT' },
      { name: 'SPEECH RECOGNITION', tag: 'FIG. 02 · MACOS' },
      { name: 'THREE.JS & GLSL', tag: 'FIG. 01 · 1984 MAC' },
      { name: 'WEB AUDIO API', tag: 'FIG. 01 · CRT CHIME' },
      { name: 'HTML5 CANVAS & PHYSICS', tag: 'FIG. 03 · BIG GUY' },
    ],
  },
  {
    number: '04',
    title: 'Quantitative & Data Systems',
    description:
      'Combining market data pipelines, systematic backtesting, and interactive research tools.',
    items: [
      { name: 'PYTHON', tag: 'FIG. 04 · PIPELINE' },
      { name: 'PANDAS & NUMPY', tag: 'FIG. 04 · DATA' },
      { name: 'STREAMLIT', tag: 'FIG. 04 · RESEARCH' },
      { name: 'NSE DATA & BACKTESTING', tag: 'FIG. 04 · QUANT' },
      { name: 'RISK & ANALYTICS', tag: 'FIG. 04 · PORTFOLIO' },
    ],
  },
];

export const skillsIntro =
  'The technical foundation of this publication relies on a strict separation of concerns—utilizing modern web architecture, native Swift engineering, quantitative Python pipelines, and custom 3D graphics to deliver high-performance, accessible, and beautifully crafted products.';

export const milestones = [
  {
    title: 'Software Engineering Experience',
    period: '2024 – Present',
    type: 'Experience',
    text: 'Building end-to-end web products with React, Node.js, and modern UI systems while sharpening product thinking through rapid iteration and clean implementation.',
  },
  {
    title: 'Computer Science Foundations',
    period: '2022 – Present',
    type: 'Education',
    text: 'Developing a strong foundation in data structures, problem solving, system design, and software development principles while working on real projects.',
  },
];

export const navItems = [
  { label: "Editor's Note", href: '#about' },
  { label: 'Work', href: '#work' },
  { label: 'Stack', href: '#stack' },
  { label: 'Contact', href: '#contact' },
];

export const indexItems = [
  { number: '01', label: "EDITOR'S NOTE", tag: 'PHILOSOPHY', href: '#about' },
  { number: '02', label: 'WORK', tag: 'SELECTED PROJECTS', href: '#work' },
  { number: '03', label: 'STACK', tag: 'TECHNICAL INDEX', href: '#stack' },
  { number: '04', label: 'CONTACT', tag: 'CORRESPONDENCE', href: '#contact' },
];
