/**
 * Ad Tagger Attribution Component
 *
 * Displays avatar and display name (or shortened pubkey) for ad segment taggers.
 *
 * AVATAR RULES:
 * - Only https:// URLs are allowed
 * - Fallback to placeholder or identicon on failure
 * - Shows loading state while profile is being fetched
 */

import { useState } from 'react'
import { TaggerProfile } from '~/services/adSegments/adSegmentTypes'

type Props = {
  taggerProfile: TaggerProfile | null
  isLoading?: boolean
  showCompact?: boolean // Compact view for list items
}

export const AdTaggerAttribution = ({ taggerProfile, isLoading = false, showCompact = false }: Props) => {
  const [imageError, setImageError] = useState(false)

  if (isLoading) {
    return (
      <div className='ad-tagger-attribution loading'>
        <div className='ad-tagger-avatar placeholder' />
        <span className='ad-tagger-name'>Loading...</span>
      </div>
    )
  }

  if (!taggerProfile) {
    return (
      <div className='ad-tagger-attribution'>
        <div className='ad-tagger-avatar placeholder' />
        <span className='ad-tagger-name'>Unknown</span>
      </div>
    )
  }

  const { avatarUrl, displayName, pubkey, about } = taggerProfile

  // Validate avatar URL (must be https://)
  const isValidAvatarUrl = avatarUrl && avatarUrl.startsWith('https://')
  const shouldShowAvatar = isValidAvatarUrl && !imageError

  // Generate display name with fallback to shortened pubkey
  const displayText = displayName || shortenPubkey(pubkey)

  const handleImageError = () => {
    setImageError(true)
  }

  return (
    <div className={`ad-tagger-attribution ${showCompact ? 'compact' : ''}`} title={about || displayText}>
      <div className='ad-tagger-avatar'>
        {shouldShowAvatar ? (
          <img
            src={avatarUrl}
            alt={`${displayText} avatar`}
            className='ad-tagger-avatar-image'
            onError={handleImageError}
          />
        ) : (
          <div className='ad-tagger-avatar-placeholder'>{getInitials(displayText)}</div>
        )}
      </div>

      {!showCompact && (
        <div className='ad-tagger-info'>
          <span className='ad-tagger-name'>{displayText}</span>
          {about && <span className='ad-tagger-about'>{about}</span>}
        </div>
      )}

      {showCompact && <span className='ad-tagger-name-compact'>{displayText}</span>}
    </div>
  )
}

/**
 * Shorten Nostr Public Key
 *
 * Shortens pubkey to format: "npub1abc...xyz" or first 8 + last 4 chars
 *
 * @param pubkey Nostr public key (npub or hex)
 * @returns Shortened pubkey string
 */
function shortenPubkey(pubkey: string): string {
  if (!pubkey) return 'Unknown'

  // If npub format, show first 12 chars + "..." + last 4 chars
  if (pubkey.startsWith('npub1')) {
    if (pubkey.length <= 16) return pubkey
    return `${pubkey.substring(0, 12)}...${pubkey.substring(pubkey.length - 4)}`
  }

  // If hex format, show first 8 chars + "..." + last 4 chars
  if (pubkey.length <= 12) return pubkey
  return `${pubkey.substring(0, 8)}...${pubkey.substring(pubkey.length - 4)}`
}

/**
 * Get Initials from Display Name
 *
 * Extracts first letter of first two words for avatar placeholder.
 *
 * @param name Display name or pubkey
 * @returns Initials (1-2 characters)
 */
function getInitials(name: string): string {
  if (!name) return '?'

  // If it's a pubkey (starts with npub or is hex), use first 2 chars
  if (name.startsWith('npub') || /^[0-9a-f]{8,}/.test(name)) {
    return name.substring(0, 2).toUpperCase()
  }

  // Otherwise, get initials from words
  const words = name.trim().split(/\s+/)
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }

  return name.substring(0, 1).toUpperCase()
}
