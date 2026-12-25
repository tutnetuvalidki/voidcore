export type Language = 'en' | 'ru' | 'ka';

export type PageRoute =
  | 'home'
  | 'marketplace'
  | 'software-detail'
  | 'upload'
  | 'developers'
  | 'developer-profile'
  | 'community'
  | 'discussion-detail'
  | 'articles'
  | 'article-detail'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'dashboard'
  | 'profile'
  | 'settings'
  | 'messages'
  | 'notifications'
  | 'cart'
  | 'checkout'
  | 'purchases'
  | 'seller'
  | 'wallet'
  | 'services'
  | 'games'
  | 'roadmap'
  | 'admin'
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'refund'
  | 'distribution'
  | 'acceptable-use'
  | 'dmca'
  | 'report'
  | 'contact';

export type UserRole = 'member' | 'verified_developer' | 'seller' | 'moderator' | 'admin';

export type AdminScope = 'sales' | 'services' | 'chat' | 'full';

export interface AdminMarker {
  uid: string;
  grantedBy: string;
  scopes: AdminScope[];
  createdAt: string;
  updatedAt?: string;
}

export interface ModerationWarningRecord {
  id: string;
  targetUid: string;
  targetName: string;
  scope: 'sales' | 'services' | 'chat';
  reason: string;
  contentType: 'software' | 'service' | 'chat_message';
  contentId: string;
  contentExcerpt: string;
  contentDeleted: boolean;
  strikeNumber: number;
  triggeredBan: boolean;
  issuedBy: string;
  issuedByEmail: string;
  createdAt: string;
}

export interface PublicProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  country: string;
  website: string;
  role: UserRole;
  reputation: number;
  followersCount: number;
  softwareCount: number;
  publicationsCount: number;
  isBanned: boolean;
  warningsCount?: number;
  banReason?: string;
  shelfNftIds?: string[];
  avatarFrame?: string;
  bannerTheme?: string;
  statusText?: string;
  referralCode?: string;
  referredBy?: string;
  showroomLighting?: string;
  showroomPodium?: string;
  showroomMood?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPrivate {
  uid: string;
  email: string;
  username: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  ageConfirmed: boolean;
  showCountry: boolean;
  allowDirectMessages: boolean;
  blockedUserIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type SoftwareCategory =
  | 'Windows Software'
  | 'Linux Software'
  | 'macOS Software'
  | 'Android Applications'
  | 'Developer Tools'
  | 'Security Tools'
  | 'Network Utilities'
  | 'Automation'
  | 'Open Source'
  | 'Plugins & Extensions'
  | 'Scripts'
  | 'Other Software';

export type ScanStatus = 'pending_review' | 'verified_clean' | 'quarantined' | 'unverified';
export type ListingStatus = 'pending' | 'published' | 'rejected' | 'archived';

export interface SoftwareProduct {
  id: string;
  title: string;
  slug: string;
  category: SoftwareCategory;
  shortDescription: string;
  description: string;
  version: string;
  platforms: string[];
  systemRequirements: string;
  price: number;
  currency: 'USD';
  license: string;
  changelog: string;
  installInstructions: string;
  usageRules: string;
  coverUrl: string;
  downloadUrl: string;
  sha256: string;
  scanStatus: ScanStatus;
  status: ListingStatus;
  sellerId: string;
  sellerName: string;
  ratingAvg: number;
  ratingCount: number;
  viewsCount: number;
  downloadsCount: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SoftwareReview {
  id: string;
  softwareId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export type PublicationType =
  | 'Software Release'
  | 'Development Log'
  | 'Tutorial'
  | 'Source Code'
  | 'Project Showcase'
  | 'Technical Article'
  | 'Update Announcement';

export interface Publication {
  id: string;
  title: string;
  type: PublicationType;
  category: string;
  excerpt: string;
  content: string;
  codeBlock: string;
  externalUrl: string;
  coverUrl: string;
  tags: string[];
  status: 'draft' | 'published';
  authorId: string;
  authorName: string;
  likesCount: number;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export type DiscussionSection =
  | 'General Discussion'
  | 'Programming'
  | 'Software Development'
  | 'Cybersecurity'
  | 'Open Source'
  | 'Project Showcase'
  | 'Help & Support'
  | 'Announcements';

export type ForumReactionKind = 'like' | 'fire' | 'idea' | 'gem';

export type ForumSortOption = 'newest' | 'liked' | 'discussed' | 'unanswered';

export type ForumStatusFilter = 'all' | 'solved' | 'poll' | 'saved';

export interface DiscussionPollOption {
  id: string;
  text: string;
  votes: number;
}

export interface DiscussionPoll {
  question: string;
  options: DiscussionPollOption[];
  totalVotes: number;
  closed?: boolean;
}

export interface Discussion {
  id: string;
  title: string;
  section: DiscussionSection;
  body: string;
  pinned: boolean;
  locked?: boolean;
  tags?: string[];
  solvedReplyId?: string;
  poll?: DiscussionPoll;
  imageUrl?: string;
  authorId: string;
  authorName: string;
  repliesCount: number;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiscussionReply {
  id: string;
  discussionId: string;
  authorId: string;
  authorName: string;
  body: string;
  quotedAuthor: string;
  quotedText: string;
  parentId?: string;
  imageUrl?: string;
  likesCount?: number;
  createdAt: string;
}

export interface CartItem {
  id: string;
  userId: string;
  softwareId: string;
  title: string;
  price: number;
  license: string;
  sellerId: string;
  sellerName: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  buyerId: string;
  buyerEmail: string;
  itemIds: string[];
  itemTitles: string[];
  subtotal: number;
  platformFee: number;
  total: number;
  currency: 'USD';
  paymentMode: 'test_unconfigured' | 'free_license';
  paymentMethodType?: 'card' | 'crypto' | 'none';
  paymentMethodLabel?: string;
  status: 'pending_payment_provider' | 'completed_free' | 'refund_requested' | 'refunded';
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethodType = 'card' | 'crypto';
export type PaymentMethodUsage = 'buy' | 'payout' | 'both';
export type CardBrand = 'Visa' | 'Mastercard' | 'Amex' | 'Mir' | 'UnionPay' | 'Other';
export type CryptoNetwork = 'USDT_TRC20' | 'ETH_ERC20' | 'USDT_BEP20' | 'BTC' | 'SOL' | 'TON';

export interface PaymentMethodRecord {
  id: string;
  userId: string;
  type: PaymentMethodType;
  label: string;
  usage: PaymentMethodUsage;
  isDefaultBuy: boolean;
  isDefaultPayout: boolean;
  // Card metadata (NEVER full card number, CVV, or expiry)
  cardBrand?: CardBrand;
  cardHolder?: string;
  cardLast4?: string;
  // Crypto public receiving address (NEVER seed phrase or private key)
  cryptoNetwork?: CryptoNetwork;
  walletAddress?: string;
  isPublicForCheckout?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SellerPublicPayout {
  sellerId: string;
  cryptoNetwork: CryptoNetwork;
  walletAddress: string;
  label: string;
  updatedAt: string;
}

export interface SellerSaleRecord {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  softwareId: string;
  softwareTitle: string;
  grossAmount: number;
  platformFee: number;
  sellerNet: number;
  currency: 'USD';
  payoutTargetType: 'card' | 'crypto' | 'unassigned';
  payoutTargetLabel: string;
  status: 'pending_payment_provider' | 'completed_free' | 'refund_requested' | 'refunded';
  createdAt: string;
}

export interface NftGiftRecord {
  id: string;
  giftId: string;
  giftName: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  editionNumber: number;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  discussionId: string;
  replyId: string;
  message: string;
  isFreePromo: boolean;
  pricePaid: number;
  currency: 'USD';
  createdAt: string;
}

export type CustomNftStatus = 'pending' | 'approved' | 'rejected';

export interface CustomNftSubmission {
  id: string;
  name: string;
  description: string;
  theme: 'Voidcore' | 'Chess' | 'Software' | 'Minecraft' | 'Other' | 'Community';
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  iconKey: string;
  accentHex: string;
  maxSupply: number;
  price: number;
  creatorId: string;
  creatorName: string;
  status: CustomNftStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export type JokeCategory = 'Programming' | 'Chess' | 'Minecraft' | 'Dev Life';

export interface JokeRecord {
  id: string;
  category: JokeCategory;
  text: string;
  authorId: string;
  authorName: string;
  likesCount: number;
  createdAt: string;
}

export type ServiceCategory =
  | 'Software Development'
  | 'Security Audit'
  | 'Minecraft & Servers'
  | 'Chess Coaching & Bots'
  | 'UI/UX Design'
  | 'DevOps & Hosting'
  | 'Code Review'
  | 'Consulting';

export interface ServiceListing {
  id: string;
  title: string;
  category: ServiceCategory;
  description: string;
  priceType: 'fixed' | 'hourly' | 'starting';
  price: number;
  currency: 'USD';
  deliveryDays: number;
  contactNote: string;
  sellerId: string;
  sellerName: string;
  status: 'active' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export type ServiceOrderStatus =
  | 'requested'
  | 'accepted'
  | 'in_progress'
  | 'in_review'
  | 'completed'
  | 'disputed'
  | 'cancelled';

export interface ServiceOrderRecord {
  id: string;
  serviceId: string;
  serviceTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  price: number;
  currency: 'USD';
  requirements: string;
  status: ServiceOrderStatus;
  disputeReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceReviewRecord {
  id: string;
  serviceId: string;
  orderId: string;
  sellerId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type MiniGameId = 'snake' | 'reflex' | 'memory';

export interface GameScoreRecord {
  id: string;
  gameId: MiniGameId;
  userId: string;
  userName: string;
  score: number;
  seasonKey: string;
  createdAt: string;
}

export type NftMarketSaleType = 'fixed' | 'auction';
export type NftMarketStatus = 'active' | 'sold' | 'cancelled';

export interface NftMarketListing {
  id: string;
  giftTxId: string;
  giftId: string;
  giftName: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  editionNumber: number;
  sellerId: string;
  sellerName: string;
  saleType: NftMarketSaleType;
  price: number;
  highestBid: number;
  highestBidderId: string;
  highestBidderName: string;
  bidCount: number;
  endsAt: string;
  status: NftMarketStatus;
  createdAt: string;
  updatedAt: string;
}

export type ChatRoom = 'General' | 'Games' | 'Chess & MC' | 'Dev Help';

export interface GlobalChatMessage {
  id: string;
  room: ChatRoom;
  authorId: string;
  authorName: string;
  body: string;
  replyToAuthor: string;
  replyToExcerpt: string;
  createdAt: string;
}

export type GameGenre = 'Arcade' | 'Puzzle' | 'Strategy' | 'Chess' | 'Action' | 'Multiplayer' | 'Simulation' | 'Other';

export interface GameListing {
  id: string;
  title: string;
  genre: GameGenre;
  description: string;
  gameUrl: string;
  controlsHint: string;
  accentHex: string;
  creatorId: string;
  creatorName: string;
  playsCount: number;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GameCommentRecord {
  id: string;
  gameId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  participants: string[];
  body: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: 'purchase' | 'sale' | 'message' | 'reply' | 'review' | 'follow' | 'update' | 'moderation' | 'order' | 'bid' | 'reward' | 'referral' | 'team';
  title: string;
  message: string;
  linkPage: string;
  read: boolean;
  createdAt: string;
}

export interface SoftwareCollection {
  id: string;
  userId: string;
  authorName: string;
  title: string;
  description: string;
  softwareIds: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  sellerId: string;
  sellerName: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt: string;
  createdAt: string;
}

export interface SoftwareBundle {
  id: string;
  title: string;
  description: string;
  sellerId: string;
  sellerName: string;
  softwareIds: string[];
  discountPercent: number;
  createdAt: string;
}

export interface DeveloperTeam {
  id: string;
  name: string;
  tag: string;
  description: string;
  accentHex: string;
  ownerId: string;
  ownerName: string;
  memberIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type RoadmapStatus = 'planned' | 'in_progress' | 'done';

export interface RoadmapIdea {
  id: string;
  title: string;
  description: string;
  category: 'core' | 'marketplace' | 'services' | 'games' | 'nft' | 'ui';
  status: RoadmapStatus;
  authorId: string;
  authorName: string;
  votesCount: number;
  voterIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type NftRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export interface NftCraftLog {
  id: string;
  userId: string;
  userName: string;
  sourceGiftIds: string[];
  sourceRarity: NftRarity;
  resultGiftId: string;
  resultGiftName: string;
  resultRarity: NftRarity;
  createdAt: string;
}

export type HackathonStatus = 'upcoming' | 'active' | 'voting' | 'completed';

export interface HackathonSubmission {
  id: string;
  title: string;
  description: string;
  projectUrl: string;
  authorId: string;
  authorName: string;
  teamTag?: string;
  votesCount: number;
  voterIds: string[];
  createdAt: string;
}

export interface HackathonEvent {
  id: string;
  title: string;
  description: string;
  theme: string;
  prizeBadge: string;
  rewardXp: number;
  endsAt: string;
  status: HackathonStatus;
  creatorId: string;
  creatorName: string;
  submissions: HackathonSubmission[];
  createdAt: string;
  updatedAt: string;
}

export type BountyStatus = 'open' | 'in_progress' | 'completed';

export interface BountyApplication {
  id: string;
  userId: string;
  userName: string;
  pitch: string;
  estimatedDays: number;
  createdAt: string;
}

export interface BountyTask {
  id: string;
  title: string;
  description: string;
  category: 'bugfix' | 'feature' | 'security' | 'design' | 'docs' | 'plugin';
  rewardUsd: number;
  rewardXp: number;
  status: BountyStatus;
  authorId: string;
  authorName: string;
  assigneeId: string;
  assigneeName: string;
  applications: BountyApplication[];
  createdAt: string;
  updatedAt: string;
}

export interface SoftwareChangelogEntry {
  id: string;
  softwareId: string;
  version: string;
  title: string;
  notes: string;
  changeType: 'major' | 'feature' | 'fix' | 'security';
  authorId: string;
  authorName: string;
  createdAt: string;
}

export type SnippetLanguage = 'typescript' | 'javascript' | 'python' | 'bash' | 'css' | 'html';

export interface CodeSnippetRecord {
  id: string;
  title: string;
  description: string;
  language: SnippetLanguage;
  code: string;
  tags: string[];
  authorId: string;
  authorName: string;
  likesCount: number;
  likedBy: string[];
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: 'software' | 'publication' | 'discussion' | 'user' | 'copyright_dmca';
  targetRef: string;
  category: string;
  details: string;
  evidenceUrl: string;
  status: 'open' | 'in_review' | 'resolved' | 'dismissed';
  createdAt: string;
  updatedAt: string;
}

export interface FileScanRecord {
  id: string;
  uploaderId: string;
  softwareId: string;
  fileName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  scanStatus: 'pending_manual_review' | 'blocked_extension' | 'verified_clean' | 'rejected';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  target: string;
  note: string;
  createdAt: string;
}
