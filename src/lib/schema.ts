import { z } from 'zod';

export const DistributionTypeSchema = z.enum([
  'official',
  'authorized-mod',
  'open-source',
]);

export const VerificationStatusSchema = z.enum([
  'verified',
  'pending',
  'rejected',
]);

export const PublicationStatusSchema = z.enum([
  'published',
  'pending',
  'quarantined',
  'rejected',
]);

export const CatalogSectionSchema = z.enum(['apps', 'games', 'mods']);

export const FaqItemSchema = z.object({
  question: z.string().min(5),
  answer: z.string().min(10),
});

export const VersionHistoryEntrySchema = z.object({
  version: z.string().min(1),
  releaseDate: z.string().min(4),
  changelog: z.string().optional(),
  androidRequirement: z.string().optional(),
  fileSize: z.string().optional(),
  source: z.string().default('official'),
  verified: z.boolean().default(true),
});

export const SeoMetadataSchema = z.object({
  title: z.string().min(10).max(120),
  description: z.string().min(30).max(200),
  keywords: z.array(z.string()).default([]),
  canonicalPath: z.string().startsWith('/'),
  noindex: z.boolean().default(false),
});

export const AppRecordSchema = z.object({
  id: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  packageName: z.string().min(3),
  name: z.string().min(1),
  developer: z.string().min(1),
  section: CatalogSectionSchema,
  category: z.string().min(1),
  distributionType: DistributionTypeSchema,
  description: z.string().min(30),
  shortSummary: z.string().min(15).max(240),
  features: z.array(z.string().min(3)).min(2),
  verifiedVersion: z.string().min(1),
  mentionedVersion: z.string().nullable().default(null),
  versionHistory: z.array(VersionHistoryEntrySchema).default([]),
  androidRequirement: z.string().min(2),
  architecture: z.array(z.string()).default(['universal']),
  fileSize: z.string().nullable().default(null),
  icon: z.string().min(1),
  screenshots: z.array(z.string()).default([]),
  officialWebsite: z.string().url().nullable().default(null),
  googlePlayUrl: z.string().url().nullable().default(null),
  repositoryUrl: z.string().url().nullable().default(null),
  downloadUrl: z.string().url(),
  downloadLabel: z.string().default('Official Download'),
  officialSource: z.string().min(2),
  license: z.string().min(2),
  whatsNew: z.string().default(''),
  installationSteps: z.array(z.string()).min(2),
  faqs: z.array(FaqItemSchema).default([]),
  relatedSlugs: z.array(z.string()).default([]),
  alternativeSlugs: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  trending: z.boolean().default(false),
  editorialPick: z.boolean().default(false),
  editorialNote: z.string().optional(),
  sourceAttribution: z.string().min(2),
  sourceMessageId: z.string().nullable().default(null),
  verificationStatus: VerificationStatusSchema,
  publicationStatus: PublicationStatusSchema,
  lastVerifiedDate: z.string().min(8),
  createdDate: z.string().min(8),
  updatedDate: z.string().min(8),
  seo: SeoMetadataSchema,
});

export const PendingDiscoverySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  normalizedName: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  mentionedVersion: z.string().nullable(),
  androidRequirement: z.string().nullable(),
  architecture: z.array(z.string()).default([]),
  fileSize: z.string().nullable().default(null),
  inferredCategory: z.string().default('utilities'),
  inferredSection: CatalogSectionSchema.default('apps'),
  source: z.string().default('Getmodpcs'),
  sourceMessageId: z.string().nullable(),
  sourceUrl: z.string().nullable().default(null),
  publishedAt: z.string().nullable().default(null),
  rawExcerpt: z.string().default(''),
  googlePlaySearchUrl: z.string().url(),
  verificationStatus: VerificationStatusSchema.default('pending'),
  publicationStatus: PublicationStatusSchema.default('pending'),
  discoveredAt: z.string(),
  notes: z.string().default('Untrusted Telegram discovery awaiting official source verification.'),
});

export const CategorySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  description: z.string().min(10),
  icon: z.string().min(1),
  section: z.enum(['apps', 'games', 'mods', 'all']).default('all'),
});

export const ImportStateSchema = z.object({
  source: z.string(),
  channelUrl: z.string().url(),
  lastMessageId: z.string().nullable(),
  processedMessageIds: z.array(z.string()).default([]),
  lastSuccessfulRun: z.string().nullable(),
  lastAttemptedRun: z.string().nullable(),
  consecutiveFailures: z.number().int().min(0).default(0),
  totalDiscovered: z.number().int().min(0).default(0),
  totalUpdated: z.number().int().min(0).default(0),
});

export const ImportLogEntrySchema = z.object({
  timestamp: z.string(),
  status: z.enum(['success', 'partial', 'failed']),
  messagesScanned: z.number().int().min(0),
  newDiscoveries: z.number().int().min(0),
  updatedRecords: z.number().int().min(0),
  duplicatesSkipped: z.number().int().min(0),
  errors: z.array(z.string()).default([]),
});

export type AppRecord = z.infer<typeof AppRecordSchema>;
export type PendingDiscovery = z.infer<typeof PendingDiscoverySchema>;
export type Category = z.infer<typeof CategorySchema>;
export type ImportState = z.infer<typeof ImportStateSchema>;
export type ImportLogEntry = z.infer<typeof ImportLogEntrySchema>;
export type VersionHistoryEntry = z.infer<typeof VersionHistoryEntrySchema>;
export type CatalogSection = z.infer<typeof CatalogSectionSchema>;
export type DistributionType = z.infer<typeof DistributionTypeSchema>;
