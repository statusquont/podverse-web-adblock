/**
 * Ad Segment Types for Podcast Ad-Blocking POC
 *
 * This module defines the core TypeScript interfaces for crowdsourced ad segments
 * that piggyback on Podcasting 2.0 JSON Chapters.
 *
 * KEY PRINCIPLES:
 * - Chapters and ad segments are INDEPENDENT layers
 * - Chapters are navigational markers (NEVER split, altered, or auto-skipped)
 * - Ad segments are overlay intervals that may occur anywhere in the timeline
 * - Auto-skip logic consults ad segments ONLY
 */

/**
 * Ad Segment
 *
 * Represents a crowdsourced advertisement interval within a podcast episode.
 * Must include both startTime AND endTime.
 * Represented as half-open intervals [startTime, endTime).
 */
export interface AdSegment {
  /** Unique identifier for this ad segment */
  id: string

  /** Start time in seconds (inclusive) */
  startTime: number

  /** End time in seconds (exclusive) */
  endTime: number

  /** Optional human-readable description (e.g., "Pre-roll ad", "Mid-roll sponsor read") */
  description?: string

  /** Nostr public key (npub/hex) of the user who tagged this ad segment */
  taggerPubkey: string

  /**
   * Optional timestamp when this ad segment was tagged
   * (for future reputation/freshness scoring)
   */
  taggedAt?: number

  /**
   * Optional confidence score (0-100)
   * For future crowdsourced voting/validation
   */
  confidence?: number
}

/**
 * Tagger Profile
 *
 * Profile information for users who tag ad segments.
 * In POC: loaded from local fixtures.
 * Future: fetched from Nostr relays (kind 0 metadata events).
 */
export interface TaggerProfile {
  /** Nostr public key (npub or hex format) */
  pubkey: string

  /** Display name (fallback to shortened pubkey if missing) */
  displayName?: string

  /** Avatar URL (must be https://, fallback to placeholder/identicon) */
  avatarUrl?: string

  /** Optional bio/about text */
  about?: string

  /**
   * Optional reputation score (0-100)
   * For future use with payment/zap-based validation
   */
  reputation?: number
}

/**
 * Episode Ad Data
 *
 * Complete ad segment data for a single episode, including metadata
 * for identity resolution and optional chapters.
 */
export interface EpisodeAdData {
  /** Primary episode identifier (RSS <guid> or fallback hash) */
  episodeKey: string

  /** Feed URL (used for fallback identity hash) */
  feedUrl?: string

  /** Enclosure URL (used for fallback identity hash) */
  enclosureUrl?: string

  /** Pub date (used for fallback identity hash) */
  pubDate?: string

  /** Array of ad segments for this episode (may be overlapping, will be merged) */
  adSegments: AdSegment[]

  /**
   * Optional chapters data (for POC test fixtures)
   * In production, chapters come from podcast RSS feed
   */
  chapters?: ChapterData[]
}

/**
 * Chapter Data (simplified for fixtures)
 *
 * Note: In production, chapters are loaded from the episode's chaptersUrl
 * and parsed into MediaRef objects. This is a simplified version for POC fixtures.
 */
export interface ChapterData {
  /** Start time (supports both numeric seconds and "HH:MM:SS(.ms)" strings) */
  startTime: number | string

  /** Chapter title */
  title: string

  /** Optional chapter image URL */
  img?: string

  /** Optional chapter link URL */
  url?: string

  /** Optional end time (calculated from next chapter if missing) */
  endTime?: number | string
}

/**
 * Merged Ad Segment
 *
 * Result of merging overlapping ad segments.
 * Always non-overlapping and sorted by startTime.
 */
export interface MergedAdSegment {
  /** Start time in seconds (inclusive) */
  startTime: number

  /** End time in seconds (exclusive) */
  endTime: number

  /** Array of original segment IDs that were merged into this segment */
  sourceSegmentIds: string[]

  /** Primary tagger (from first source segment) */
  primaryTaggerPubkey: string

  /** All taggers who contributed to this merged segment */
  allTaggerPubkeys: string[]
}

/**
 * Player Ad Skip State
 *
 * Internal state for tracking auto-skip behavior with guards.
 */
export interface PlayerAdSkipState {
  /** ID of the ad segment currently being played (or null if not in an ad) */
  currentAdSegmentId: string | null

  /** ID of the last ad segment that was auto-skipped */
  lastSkippedSegmentId: string | null

  /** Timestamp (ms) when the last skip occurred */
  lastSkipAtMs: number

  /** Whether auto-skip is enabled (user toggle) */
  skipAdsEnabled: boolean
}

/**
 * Ad Segment Provider Interface
 *
 * Abstraction for fetching ad segments and tagger profiles.
 * Allows swapping implementations without refactoring.
 *
 * POC Implementation: FixtureAdSegmentProvider (reads local JSON)
 * Future Implementation: NostrAdSegmentProvider (queries Nostr relays)
 */
export interface AdSegmentProvider {
  /**
   * Fetch ad segments for a given episode
   * @param episodeKey Primary episode identifier (GUID or hash)
   * @returns Promise resolving to array of ad segments (may be overlapping)
   */
  fetchAdSegments(episodeKey: string): Promise<AdSegment[]>

  /**
   * Fetch tagger profile by public key
   * @param pubkey Nostr public key (npub or hex)
   * @returns Promise resolving to tagger profile (or null if not found)
   */
  fetchTaggerProfile(pubkey: string): Promise<TaggerProfile | null>

  /**
   * Optional: Fetch complete episode ad data (segments + metadata)
   * @param episodeKey Primary episode identifier
   * @returns Promise resolving to complete episode ad data
   */
  fetchEpisodeAdData?(episodeKey: string): Promise<EpisodeAdData | null>
}

/**
 * Validation Error Types
 */
export enum AdSegmentValidationError {
  MISSING_END_TIME = 'MISSING_END_TIME',
  INVALID_TIME_RANGE = 'INVALID_TIME_RANGE', // endTime <= startTime
  NEGATIVE_TIME = 'NEGATIVE_TIME',
  MISSING_TAGGER = 'MISSING_TAGGER',
}

/**
 * Validation Result
 */
export interface AdSegmentValidationResult {
  valid: boolean
  errors: AdSegmentValidationError[]
  segment: AdSegment
}
