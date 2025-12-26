/**
 * Player Ad Skip Logic (POC)
 *
 * Implements auto-skip behavior for ad segments with guards to prevent:
 * - Re-skipping the same segment due to timeupdate loops
 * - Skip loops from seeking precision issues
 * - Unintentional skips when user scrubs into ads
 *
 * ARCHITECTURE:
 * - This logic lives in the playback/service layer, NOT UI rendering
 * - UI only reflects state and toggles Skip Ads ON/OFF
 * - Integrates with existing player.tsx service module
 *
 * SKIP GUARDS:
 * - Track currentAdSegmentId, lastSkippedSegmentId, lastSkipAtMs
 * - Only skip once per segment entry
 * - Allow re-skip if user leaves segment and re-enters (scrubbing backward)
 * - Implement debounce window (500-1500ms) to handle seek imprecision
 */

import { MergedAdSegment } from '../adSegments/adSegmentTypes'
import { findAdSegmentAtTime } from '../adSegments/adSegmentMerge'

/**
 * Player Ad Skip State
 *
 * Internal state for tracking auto-skip behavior.
 */
interface PlayerAdSkipState {
  /** ID of the ad segment currently being played (or null if not in an ad) */
  currentAdSegmentId: string | null

  /** ID of the last ad segment that was auto-skipped */
  lastSkippedSegmentId: string | null

  /** Timestamp (ms) when the last skip occurred */
  lastSkipAtMs: number

  /** Whether auto-skip is enabled (user toggle) */
  skipAdsEnabled: boolean

  /** Merged ad segments for current episode */
  mergedAdSegments: MergedAdSegment[]
}

/**
 * Skip Debounce Window (milliseconds)
 *
 * Minimum time between skip attempts to prevent loops.
 * Allows for seek imprecision and browser timeupdate variability.
 */
const SKIP_DEBOUNCE_MS = 1000

/**
 * Player Ad Skip Manager
 *
 * Singleton class that manages ad skip state and logic.
 */
class PlayerAdSkipManager {
  private state: PlayerAdSkipState = {
    currentAdSegmentId: null,
    lastSkippedSegmentId: null,
    lastSkipAtMs: 0,
    skipAdsEnabled: false, // Default OFF (user must opt-in)
    mergedAdSegments: [],
  }

  /**
   * Set Skip Ads Enabled
   *
   * User toggle for enabling/disabling auto-skip.
   *
   * @param enabled Whether skip ads is enabled
   */
  setSkipAdsEnabled(enabled: boolean): void {
    this.state.skipAdsEnabled = enabled

    // Reset skip state when toggling to prevent unexpected behavior
    if (!enabled) {
      this.state.currentAdSegmentId = null
      this.state.lastSkippedSegmentId = null
      this.state.lastSkipAtMs = 0
    }
  }

  /**
   * Get Skip Ads Enabled
   *
   * @returns Current skip ads enabled state
   */
  getSkipAdsEnabled(): boolean {
    return this.state.skipAdsEnabled
  }

  /**
   * Set Merged Ad Segments
   *
   * Update ad segments for current episode.
   * Call this when loading a new episode or when ad segments are updated.
   *
   * @param segments Array of merged ad segments (non-overlapping, sorted)
   */
  setMergedAdSegments(segments: MergedAdSegment[]): void {
    this.state.mergedAdSegments = segments

    // Reset skip state when segments change
    this.state.currentAdSegmentId = null
    this.state.lastSkippedSegmentId = null
    this.state.lastSkipAtMs = 0
  }

  /**
   * Get Merged Ad Segments
   *
   * @returns Current merged ad segments
   */
  getMergedAdSegments(): MergedAdSegment[] {
    return this.state.mergedAdSegments
  }

  /**
   * Handle Playback Time Update
   *
   * Called on every timeupdate event from the player.
   * Checks if current time is in an ad segment and skips if needed.
   *
   * GUARDS:
   * - Only skip if skipAdsEnabled === true
   * - Only skip if currentAdSegmentId changed OR re-entered after leaving
   * - Only skip if debounce window has elapsed
   *
   * @param currentTimeSeconds Current playback time in seconds
   * @param seekFunction Function to seek to a specific time (in seconds)
   * @returns True if a skip was performed, false otherwise
   */
  handleTimeUpdate(currentTimeSeconds: number, seekFunction: (time: number) => void): boolean {
    // Guard: Skip disabled
    if (!this.state.skipAdsEnabled) {
      this.updateCurrentAdSegmentId(currentTimeSeconds)
      return false
    }

    // Guard: No ad segments loaded
    if (this.state.mergedAdSegments.length === 0) {
      return false
    }

    // Find ad segment at current time
    const adSegment = findAdSegmentAtTime(this.state.mergedAdSegments, currentTimeSeconds)

    // Update current ad segment ID
    const previousAdSegmentId = this.state.currentAdSegmentId
    const newAdSegmentId = adSegment ? this.generateSegmentId(adSegment) : null
    this.state.currentAdSegmentId = newAdSegmentId

    // Not in an ad segment
    if (!adSegment) {
      return false
    }

    // Determine if we should skip
    const shouldSkip = this.shouldSkipAdSegment(newAdSegmentId!, previousAdSegmentId)

    if (shouldSkip) {
      // Perform skip
      const skipToTime = adSegment.endTime

      console.log(
        `[AdSkip] Skipping ad segment [${adSegment.startTime.toFixed(1)}s - ${adSegment.endTime.toFixed(1)}s] → seeking to ${skipToTime.toFixed(1)}s`
      )

      seekFunction(skipToTime)

      // Update skip state
      this.state.lastSkippedSegmentId = newAdSegmentId
      this.state.lastSkipAtMs = Date.now()

      return true
    }

    return false
  }

  /**
   * Should Skip Ad Segment
   *
   * Determines if we should skip based on guards.
   *
   * Skip if:
   * - We just entered a new ad segment (not currently in an ad)
   * - We re-entered an ad segment after leaving it
   * - Debounce window has elapsed since last skip
   *
   * Don't skip if:
   * - We're still in the same ad segment (prevent re-skip loops)
   * - We just skipped this segment recently (debounce)
   *
   * @param newAdSegmentId Current ad segment ID
   * @param previousAdSegmentId Previous ad segment ID
   * @returns True if should skip, false otherwise
   */
  private shouldSkipAdSegment(newAdSegmentId: string, previousAdSegmentId: string | null): boolean {
    const now = Date.now()

    // Guard: Debounce - don't skip if we just skipped recently
    const timeSinceLastSkip = now - this.state.lastSkipAtMs
    if (timeSinceLastSkip < SKIP_DEBOUNCE_MS) {
      return false
    }

    // Case 1: Entering a new ad segment (transitioning from no-ad or different ad)
    if (newAdSegmentId !== previousAdSegmentId) {
      return true
    }

    // Case 2: Re-entering the same segment we previously skipped
    // (User scrubbed backward into the ad)
    if (newAdSegmentId === this.state.lastSkippedSegmentId && previousAdSegmentId === null) {
      return true
    }

    // Case 3: Still in the same ad segment - don't re-skip
    return false
  }

  /**
   * Update Current Ad Segment ID (Without Skipping)
   *
   * Updates internal state to track which ad segment (if any) we're in.
   * Used when skip is disabled.
   *
   * @param currentTimeSeconds Current playback time in seconds
   */
  private updateCurrentAdSegmentId(currentTimeSeconds: number): void {
    const adSegment = findAdSegmentAtTime(this.state.mergedAdSegments, currentTimeSeconds)
    this.state.currentAdSegmentId = adSegment ? this.generateSegmentId(adSegment) : null
  }

  /**
   * Generate Segment ID
   *
   * Creates a unique ID for an ad segment based on time range.
   *
   * @param segment Merged ad segment
   * @returns Unique segment ID
   */
  private generateSegmentId(segment: MergedAdSegment): string {
    return `ad_${segment.startTime.toFixed(3)}_${segment.endTime.toFixed(3)}`
  }

  /**
   * Reset State
   *
   * Resets all skip state (useful when loading new episode or clearing player).
   */
  reset(): void {
    this.state.currentAdSegmentId = null
    this.state.lastSkippedSegmentId = null
    this.state.lastSkipAtMs = 0
    this.state.mergedAdSegments = []
    // Note: skipAdsEnabled persists across episodes (user preference)
  }

  /**
   * Get Current State (for debugging/testing)
   */
  getState(): Readonly<PlayerAdSkipState> {
    return { ...this.state }
  }
}

/**
 * Singleton Instance
 *
 * Export singleton for use across player modules.
 */
export const playerAdSkipManager = new PlayerAdSkipManager()

/**
 * Public API Functions
 *
 * These are the main functions to be called from player.tsx
 */

/**
 * Initialize Ad Skip for Episode
 *
 * Call this when loading a new episode.
 *
 * @param mergedAdSegments Merged ad segments for the episode
 */
export function initializeAdSkipForEpisode(mergedAdSegments: MergedAdSegment[]): void {
  playerAdSkipManager.setMergedAdSegments(mergedAdSegments)
}

/**
 * Handle Player Time Update
 *
 * Call this on every timeupdate event from the audio player.
 *
 * @param currentTimeSeconds Current playback time in seconds
 * @param seekFunction Function to seek to a specific time (in seconds)
 * @returns True if a skip was performed, false otherwise
 */
export function handlePlayerTimeUpdate(
  currentTimeSeconds: number,
  seekFunction: (time: number) => void
): boolean {
  return playerAdSkipManager.handleTimeUpdate(currentTimeSeconds, seekFunction)
}

/**
 * Toggle Skip Ads
 *
 * User-facing toggle for enabling/disabling auto-skip.
 *
 * @param enabled Whether skip ads should be enabled
 */
export function setSkipAdsEnabled(enabled: boolean): void {
  playerAdSkipManager.setSkipAdsEnabled(enabled)
}

/**
 * Get Skip Ads Enabled
 *
 * @returns Current skip ads enabled state
 */
export function getSkipAdsEnabled(): boolean {
  return playerAdSkipManager.getSkipAdsEnabled()
}

/**
 * Get Merged Ad Segments
 *
 * @returns Current merged ad segments for the playing episode
 */
export function getMergedAdSegments(): MergedAdSegment[] {
  return playerAdSkipManager.getMergedAdSegments()
}

/**
 * Reset Ad Skip State
 *
 * Call this when clearing the player or loading a new episode.
 */
export function resetAdSkipState(): void {
  playerAdSkipManager.reset()
}

// TODO: Future Nostr Integration Points
// - Add event logging for skip analytics (send to relay for crowdsourced validation)
// - Implement skip confirmation feedback (user can report false positives)
// - Add support for dynamic ad segment updates during playback (WebSocket relay subscriptions)
// - Consider adding "Report Incorrect Ad Segment" button (creates negative vote event)
// - Implement zap-based trust scoring (higher-zapped taggers get priority)
