/**
 * Ad Segment List Component
 *
 * Displays a list of ad segments for the current episode.
 * Separate from chapters list to maintain clean separation.
 */

import { useTranslation } from 'react-i18next'
import { MergedAdSegment } from '~/services/adSegments/adSegmentTypes'
import { MainContentSection } from '~/components'
import { AdSegmentListItem } from './AdSegmentListItem'

type Props = {
  adSegments: MergedAdSegment[]
  episodeImageUrl?: string
  isLoading?: boolean
}

const keyPrefix = 'ad-segments'

export const AdSegmentList = ({ adSegments, episodeImageUrl, isLoading }: Props) => {
  const { t } = useTranslation()

  // Don't render if no ad segments
  if (!adSegments || adSegments.length === 0) {
    return null
  }

  const generateAdSegmentListElements = () => {
    return adSegments.map((adSegment, index) => {
      const segmentId = `ad_${adSegment.startTime}_${adSegment.endTime}`
      return (
        <AdSegmentListItem
          key={`${keyPrefix}-${index}-${segmentId}`}
          adSegment={adSegment}
          episodeImageUrl={episodeImageUrl}
        />
      )
    })
  }

  const adSegmentNodes = generateAdSegmentListElements()

  return (
    <div className='ad-segments'>
      <MainContentSection
        headerText={`${t('Ad Segments')} (${adSegments.length})`}
        isLoading={isLoading}
      >
        <div className='ad-segments-info'>
          <p className='ad-segments-description'>
            {t('AdSegmentsDescription', {
              defaultValue:
                'These ad segments have been crowdsourced by the community. Enable "Skip Ads" in the player to automatically skip them.',
            })}
          </p>
        </div>
        {adSegmentNodes}
      </MainContentSection>
      <hr />
    </div>
  )
}
