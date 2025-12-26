/**
 * Ad Segment List Item Component
 *
 * Displays a single ad segment in a list, similar to ClipListItem but for ads.
 * Shows time range, description, and tagger attribution.
 */

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { MergedAdSegment, TaggerProfile } from '~/services/adSegments/adSegmentTypes'
import { fixtureAdSegmentProvider } from '~/services/adSegments/adSegmentFixtureProvider'
import { readableClipTime } from 'podverse-shared'
import { playerSeekTo } from '~/services/player/player'
import { AdTaggerAttribution } from './AdTaggerAttribution'

type Props = {
  adSegment: MergedAdSegment
  episodeImageUrl?: string
}

export const AdSegmentListItem = ({ adSegment, episodeImageUrl }: Props) => {
  const { t } = useTranslation()
  const [taggerProfile, setTaggerProfile] = useState<TaggerProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const { startTime, endTime, primaryTaggerPubkey } = adSegment

  // Load tagger profile on mount
  useEffect(() => {
    let isMounted = true

    const loadTaggerProfile = async () => {
      try {
        const profile = await fixtureAdSegmentProvider.fetchTaggerProfile(primaryTaggerPubkey)
        if (isMounted) {
          setTaggerProfile(profile)
          setIsLoading(false)
        }
      } catch (error) {
        console.error('[AdSegmentListItem] Failed to load tagger profile:', error)
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadTaggerProfile()

    return () => {
      isMounted = false
    }
  }, [primaryTaggerPubkey])

  const handleClick = () => {
    playerSeekTo(startTime)
  }

  const duration = endTime - startTime
  const formattedStartTime = readableClipTime(startTime)
  const formattedEndTime = readableClipTime(endTime)
  const formattedDuration = readableClipTime(duration)

  return (
    <div
      className='ad-segment-list-item clip-list-item'
      onClick={handleClick}
      role='button'
      tabIndex={0}
      onKeyPress={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleClick()
        }
      }}
    >
      <div className='ad-segment-content'>
        <div className='ad-segment-badge'>
          <span className='ad-badge'>{t('Ad')}</span>
        </div>

        <div className='ad-segment-time-info'>
          <div className='ad-segment-times'>
            <span className='ad-segment-time-start'>{formattedStartTime}</span>
            <span className='ad-segment-time-separator'> → </span>
            <span className='ad-segment-time-end'>{formattedEndTime}</span>
            <span className='ad-segment-duration'> ({formattedDuration})</span>
          </div>
        </div>

        <div className='ad-segment-tagger'>
          <AdTaggerAttribution taggerProfile={taggerProfile} isLoading={isLoading} showCompact={true} />
        </div>
      </div>
    </div>
  )
}
