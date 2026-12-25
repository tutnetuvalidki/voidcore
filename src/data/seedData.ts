import type {
  PublicProfile,
  SoftwareProduct,
  Publication,
  Discussion,
  SoftwareCategory,
  DiscussionSection,
} from '../types';

import heroVoidcoreImg from '../assets/images/hero_voidcore_obsidian_1797799550487.jpg';
import articleArchitectureImg from '../assets/images/article_architecture_cover_1797799554835.jpg';
import softwarePrismMeshImg from '../assets/images/software_prism_mesh_1797799553571.jpg';

export const HERO_BANNER_IMAGE = heroVoidcoreImg;
export const ARTICLE_COVER_IMAGE = articleArchitectureImg;

export const SOFTWARE_CATEGORIES: SoftwareCategory[] = [
  'Windows Software',
  'Linux Software',
  'macOS Software',
  'Android Applications',
  'Developer Tools',
  'Security Tools',
  'Network Utilities',
  'Automation',
  'Open Source',
  'Plugins & Extensions',
  'Scripts',
  'Other Software',
];

export const DISCUSSION_SECTIONS: DiscussionSection[] = [
  'General Discussion',
  'Programming',
  'Software Development',
  'Cybersecurity',
  'Open Source',
  'Project Showcase',
  'Help & Support',
  'Announcements',
];

export const PUBLICATION_TYPES = [
  'Software Release',
  'Development Log',
  'Tutorial',
  'Source Code',
  'Project Showcase',
  'Technical Article',
  'Update Announcement',
] as const;

export const SEED_DEVELOPERS: PublicProfile[] = [
  {
    uid: 'dev_elena_k',
    username: 'elenak',
    displayName: 'Elena K.',
    bio: 'Systems engineer focused on reproducible builds, Linux kernel observability, and memory-safe CLI tooling.',
    avatarUrl: '',
    country: 'Germany',
    website: 'https://github.com/voidcore-community',
    role: 'verified_developer',
    reputation: 1240,
    followersCount: 382,
    softwareCount: 3,
    publicationsCount: 4,
    isBanned: false,
    createdAt: '2026-01-14T10:00:00Z',
    updatedAt: '2026-03-01T12:00:00Z',
  },
  {
    uid: 'dev_giorgi_m',
    username: 'giorgim',
    displayName: 'Giorgi Maisuradze',
    bio: 'Network security researcher building transparent packet inspection and defensive firewall auditing utilities.',
    avatarUrl: '',
    country: 'Georgia',
    website: 'https://voidcore.example',
    role: 'seller',
    reputation: 980,
    followersCount: 245,
    softwareCount: 2,
    publicationsCount: 2,
    isBanned: false,
    createdAt: '2026-01-22T09:00:00Z',
    updatedAt: '2026-03-10T15:30:00Z',
  },
  {
    uid: 'dev_marcus_t',
    username: 'marcust',
    displayName: 'Marcus Thorn',
    bio: 'Compiler tooling author and cross-platform UI architect publishing lightweight developer extensions.',
    avatarUrl: '',
    country: 'Netherlands',
    website: 'https://voidcore.example',
    role: 'verified_developer',
    reputation: 810,
    followersCount: 194,
    softwareCount: 2,
    publicationsCount: 3,
    isBanned: false,
    createdAt: '2026-02-02T14:20:00Z',
    updatedAt: '2026-03-14T08:45:00Z',
  },
];

export const SEED_SOFTWARE: SoftwareProduct[] = [];

export const SEED_PUBLICATIONS: Publication[] = [
  {
    id: 'pub-reproducible-builds',
    title: 'Designing Verifiable Software Releases with SHA-256 Manifests',
    type: 'Technical Article',
    category: 'Security Tools',
    excerpt: 'Why checksums alone are not enough, and how deterministic build graphs give buyers real provenance.',
    content:
      'When developers ship binary packages on an independent marketplace, trust must be engineered rather than claimed. Publishing a raw download link without hash verification forces users to assume nothing changed between build time and download time.\n\nA practical distribution pipeline starts by stripping non-deterministic timestamps, pinning dependency lockfiles, generating a SHA-256 digest in a clean container, and refusing to publish binaries until manual review or automated antivirus scanning passes.\n\nOn VOIDCORE, every uploaded file produces a browser-side SHA-256 digest before inspection, and public download URLs remain locked whenever a file is pending review.',
    codeBlock: `export async function computeSha256(file: File): Promise<string> {\n  const buffer = await file.arrayBuffer();\n  const digest = await crypto.subtle.digest('SHA-256', buffer);\n  return Array.from(new Uint8Array(digest))\n    .map((b) => b.toString(16).padStart(2, '0'))\n    .join('');\n}`,
    externalUrl: '',
    coverUrl: ARTICLE_COVER_IMAGE,
    tags: ['security', 'sha256', 'releases'],
    status: 'published',
    authorId: 'dev_elena_k',
    authorName: 'Elena K.',
    likesCount: 64,
    viewsCount: 910,
    createdAt: '2026-03-12T10:00:00Z',
    updatedAt: '2026-03-12T10:00:00Z',
  },
  {
    id: 'pub-zero-telemetry-cli',
    title: 'Building Fast Local-First Network Diagnostics Without Telemetry',
    type: 'Development Log',
    category: 'Network Utilities',
    excerpt: 'Lessons from shipping NetTrace Open CLI across Linux, macOS, and Windows with zero runtime dependencies.',
    content:
      'Shipping a cross-platform network tool usually attracts sprawling runtime dependencies. By keeping socket inspection native and structuring diagnostics as plain JSON streams, NetTrace stays under 6 MB compressed and starts in under 15 milliseconds.\n\nAlways restrict diagnostics to explicitly authorized hosts and respect OS permission boundaries instead of asking for permanent elevated daemon access.',
    codeBlock: `// Structured diagnostic output example\ntype ProbeResult = {\n  host: string;\n  tlsVersion: string;\n  certDaysRemaining: number;\n  latencyMs: number;\n};`,
    externalUrl: '',
    coverUrl: softwarePrismMeshImg,
    tags: ['network', 'cli', 'devlog'],
    status: 'published',
    authorId: 'dev_giorgi_m',
    authorName: 'Giorgi Maisuradze',
    likesCount: 42,
    viewsCount: 640,
    createdAt: '2026-03-15T14:30:00Z',
    updatedAt: '2026-03-15T14:30:00Z',
  },
  {
    id: 'pub-voidcore-launch-notes',
    title: 'VOIDCORE Platform Architecture & Review Policy Update',
    type: 'Update Announcement',
    category: 'Open Source',
    excerpt: 'Summary of our file quarantine workflow, honest payment test mode notice, and multilingual support.',
    content:
      'This release introduces trilingual navigation (English, Russian, and Georgian), a transparent quarantine review queue for uploaded packages, and structured legal complaint reporting for copyright and abuse notices.\n\nReminder: until a regional payment provider is linked via server secrets, paid checkout records run strictly in pending test mode without processing credit card data.',
    codeBlock: '',
    externalUrl: '',
    coverUrl: HERO_BANNER_IMAGE,
    tags: ['platform', 'policy', 'update'],
    status: 'published',
    authorId: 'dev_marcus_t',
    authorName: 'Marcus Thorn',
    likesCount: 51,
    viewsCount: 820,
    createdAt: '2026-03-17T09:00:00Z',
    updatedAt: '2026-03-17T09:00:00Z',
  },
];

export const SEED_DISCUSSIONS: Discussion[] = [
  {
    id: 'topic-verified-builds-standard',
    title: 'What minimum verification standards should commercial software pass before listing?',
    section: 'Announcements',
    body: 'We are collecting feedback from independent authors and enterprise buyers on checksum verification, SBOM attachments, and code-signing requirements. Share your take below or tag @elenak with suggestions.\n\nVote in the poll so we can prioritize the next platform security milestone.',
    pinned: true,
    tags: ['security', 'releases', 'policy'],
    poll: {
      question: 'Which verification feature should VOIDCORE prioritize first?',
      options: [
        { id: 'opt_1', text: 'Signed SHA-256 release manifests', votes: 19 },
        { id: 'opt_2', text: 'Automated SBOM dependency reports', votes: 11 },
        { id: 'opt_3', text: 'Reproducible container build badges', votes: 14 },
        { id: 'opt_4', text: 'Manual security reviewer notes', votes: 7 },
      ],
      totalVotes: 51,
      closed: false,
    },
    authorId: 'dev_elena_k',
    authorName: 'Elena K.',
    repliesCount: 2,
    likesCount: 31,
    createdAt: '2026-03-10T11:00:00Z',
    updatedAt: '2026-03-16T12:00:00Z',
  },
  {
    id: 'topic-ebpf-linux-tooling',
    title: 'Best practices for packaging eBPF utilities across Ubuntu LTS and Arch Linux',
    section: 'Software Development',
    body: 'Has anyone compared CO-RE BTF bundling versus shipping a lightweight fallback parser for kernels older than 5.15? Sharing benchmark notes from Aether SysMon.\n\nWe target both Ubuntu 22.04 LTS and rolling Arch kernels using `libbpf` and a single static binary.',
    pinned: false,
    tags: ['linux', 'ebpf', 'packaging'],
    solvedReplyId: 'seed-reply-ebpf-1',
    authorId: 'dev_giorgi_m',
    authorName: 'Giorgi Maisuradze',
    repliesCount: 2,
    likesCount: 18,
    createdAt: '2026-03-14T15:20:00Z',
    updatedAt: '2026-03-15T09:40:00Z',
  },
  {
    id: 'topic-defensive-csp-checklist',
    title: 'Minimal CSP and input-validation checklist for modern TypeScript apps',
    section: 'Cybersecurity',
    body: 'Let us compile a practical checklist covering safe URL scheme parsing, parameterized queries, and server-side ownership enforcement without breaking developer ergonomics.\n\n```ts\nexport function isSafeLink(raw: string): boolean {\n  try {\n    const url = new URL(raw);\n    return url.protocol === "https:";\n  } catch {\n    return false;\n  }\n}\n```\n\nReply with your go-to checks or mention @marcust to add them to the community guide.',
    pinned: false,
    tags: ['typescript', 'security', 'csp'],
    authorId: 'dev_marcus_t',
    authorName: 'Marcus Thorn',
    repliesCount: 1,
    likesCount: 24,
    createdAt: '2026-03-16T17:10:00Z',
    updatedAt: '2026-03-16T17:10:00Z',
  },
];

export const SEED_DISCUSSION_REPLIES: Record<
  string,
  Array<{
    id: string;
    discussionId: string;
    authorId: string;
    authorName: string;
    body: string;
    quotedAuthor: string;
    quotedText: string;
    likesCount: number;
    createdAt: string;
  }>
> = {
  'topic-verified-builds-standard': [
    {
      id: 'seed-reply-verif-1',
      discussionId: 'topic-verified-builds-standard',
      authorId: 'dev_giorgi_m',
      authorName: 'Giorgi Maisuradze',
      body: 'Signed SHA-256 manifests are the highest value first step. Buyers can verify downloads locally in one command without trusting extra infrastructure.',
      quotedAuthor: '',
      quotedText: '',
      likesCount: 9,
      createdAt: '2026-03-11T08:30:00Z',
    },
    {
      id: 'seed-reply-verif-2',
      discussionId: 'topic-verified-builds-standard',
      authorId: 'dev_marcus_t',
      authorName: 'Marcus Thorn',
      body: 'Agreed with @giorgim — plus attaching a lightweight JSON SBOM helps teams spot outdated transitive packages before deploying.',
      quotedAuthor: 'Giorgi Maisuradze',
      quotedText: 'Signed SHA-256 manifests are the highest value first step.',
      likesCount: 6,
      createdAt: '2026-03-12T14:15:00Z',
    },
  ],
  'topic-ebpf-linux-tooling': [
    {
      id: 'seed-reply-ebpf-1',
      discussionId: 'topic-ebpf-linux-tooling',
      authorId: 'dev_elena_k',
      authorName: 'Elena K.',
      body: 'Shipping CO-RE with embedded min-BTF from `btfhub` keeps the binary under 3 MB and handles both Ubuntu LTS and Arch reliably:\n\n```bash\nbpftool gen min_core_btf vmlinux.btf app.bpf.o app-min.btf\n```\n\nFall back to `/proc` metrics automatically only when kernel BTF is missing.',
      quotedAuthor: '',
      quotedText: '',
      likesCount: 14,
      createdAt: '2026-03-14T19:00:00Z',
    },
    {
      id: 'seed-reply-ebpf-2',
      discussionId: 'topic-ebpf-linux-tooling',
      authorId: 'dev_giorgi_m',
      authorName: 'Giorgi Maisuradze',
      body: 'Tested this exact approach on Ubuntu 22.04 and Arch 6.x — startup dropped below 20 ms with zero runtime warnings. Marked as best answer!',
      quotedAuthor: 'Elena K.',
      quotedText: 'Shipping CO-RE with embedded min-BTF from btfhub keeps the binary under 3 MB',
      likesCount: 5,
      createdAt: '2026-03-15T09:40:00Z',
    },
  ],
  'topic-defensive-csp-checklist': [
    {
      id: 'seed-reply-csp-1',
      discussionId: 'topic-defensive-csp-checklist',
      authorId: 'dev_elena_k',
      authorName: 'Elena K.',
      body: 'Also always add `rel="noopener noreferrer"` on external anchors and render user text through React nodes instead of raw HTML strings.',
      quotedAuthor: '',
      quotedText: '',
      likesCount: 8,
      createdAt: '2026-03-16T19:20:00Z',
    },
  ],
};

export const PLATFORM_UPDATES = [
  {
    id: 'upd-1',
    date: 'March 2026',
    title: 'Trilingual interface support (English, Russian, Georgian)',
    summary: 'Full navigation, storefront headers, and checkout disclosures switch cleanly between EN, RU, and KA.',
  },
  {
    id: 'upd-2',
    date: 'March 2026',
    title: 'Client SHA-256 verification and file quarantine pipeline',
    summary: 'Every uploaded build is hashed in the browser and checked against extension rules before moderator review.',
  },
  {
    id: 'upd-3',
    date: 'February 2026',
    title: 'Honest payment provider status and legal compliance hub',
    summary: 'Dedicated DMCA, abuse reporting, distribution policy, and transparent test-mode order tracking.',
  },
];
