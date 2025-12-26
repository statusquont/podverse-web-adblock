import { useState, useRef, useEffect } from 'react'
import { extractEpisodeKeyFromNowPlayingItem } from '~/services/adSegments/adSegmentIdentity'
import { fixtureAdSegmentProvider } from '~/services/adSegments/adSegmentFixtureProvider'
import { mergeAdSegments } from '~/services/adSegments/adSegmentMerge'
import { findAdSegmentAtTime } from '~/services/adSegments/adSegmentMerge'
import type { MergedAdSegment } from '~/services/adSegments/adSegmentTypes'

const testEpisodes = [
  {
    id: 1,
    name: 'Test 1: What Bitcoin Did',
    guid: 'ec8b4655-cb61-4d69-87ee-dbdba77c0a62',
    feedUrl: 'https://feeds.fountain.fm/UZSKQcrOnhqYS1JopxGg',
    mediaUrl:
      'https://feeds.fountain.fm/UZSKQcrOnhqYS1JopxGg/items/RpJavE7EEgZNW5hpgUDJ/files/AUDIO---DEFAULT---dcfdc6d6-489e-4ac7-b9a4-5629cc632395.mp3',
    localMp3: '/test-podcasts/AUDIO---DEFAULT---dcfdc6d6-489e-4ac7-b9a4-5629cc632395.mp3',
    expectedAds: [
      { start: 2, end: 60, desc: 'Pre-roll (00:00:02 - 00:01:00)' },
      { start: 669, end: 815, desc: 'Mid-roll #1 (00:11:09 - 00:13:35)' },
      { start: 2263, end: 2403, desc: 'Mid-roll #2 (00:37:43 - 00:40:03)' },
    ],
  },
  {
    id: 2,
    name: 'Test 2: TFTC',
    guid: '2d4217bb-799b-4192-a559-348e82e2ea0e',
    feedUrl: 'https://feeds.fountain.fm/ZwwaDULvAj0yZvJ5kdB9/',
    mediaUrl:
      'https://feeds.fountain.fm/ZwwaDULvAj0yZvJ5kdB9/items/oQBhreJIa5P98Zh0AUmh/files/AUDIO---DEFAULT---34eb3a45-d135-453e-a790-58a744da35ba.mp3',
    localMp3: '/test-podcasts/AUDIO---DEFAULT---34eb3a45-d135-453e-a790-58a744da35ba.mp3',
    expectedAds: [
      { start: 3, end: 31, desc: 'Pre-roll (00:00:03 - 00:00:31)' },
      { start: 1632, end: 1759, desc: 'Mid-roll #1 (00:27:12 - 00:29:19)' },
      { start: 2569, end: 2689, desc: 'Mid-roll #2 (00:42:49 - 00:44:49)' },
    ],
  },
  {
    id: 3,
    name: 'Test 3: TIP (CDATA)',
    guid: '<![CDATA[ b47746b8-daa3-11f0-b08a-233a79f7667c ]]>',
    feedUrl: 'https://feeds.megaphone.fm/PPLLC8974708240',
    mediaUrl:
      'https://www.podtrac.com/pts/redirect.mp3/pdst.fm/e/traffic.megaphone.fm/PPLLC1896786790.mp3',
    localMp3: '/test-podcasts/PPLLC1896786790.mp3',
    expectedAds: [
      { start: 50, end: 88, desc: 'Pre-roll (00:00:50 - 00:01:28)' },
      { start: 963, end: 1196, desc: 'Mid-roll #1 (00:16:03 - 00:19:56)' },
      { start: 1922, end: 2133, desc: 'Mid-roll #2 (00:32:02 - 00:35:33)' },
    ],
  },
]

const formatTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }
  return `${m}:${s.toString().padStart(2, '0')}`
}

const TestAdSkip = () => {
  const [selectedEpisode, setSelectedEpisode] = useState(testEpisodes[0])
  const [mergedSegments, setMergedSegments] = useState<MergedAdSegment[]>([])
  const [skipAdsEnabled, setSkipAdsEnabled] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [skipLog, setSkipLog] = useState<string[]>([])
  const [lastSkippedSegmentId, setLastSkippedSegmentId] = useState<string | null>(null)
  const [lastSkipAtMs, setLastSkipAtMs] = useState(0)
  const [currentAdSegmentId, setCurrentAdSegmentId] = useState<string | null>(null)

  const audioRef = useRef<HTMLAudioElement>(null)

  const SKIP_DEBOUNCE_MS = 1000

  // Load ad segments when episode changes
  useEffect(() => {
    const loadAdSegments = async () => {
      try {
        const episodeKey = extractEpisodeKeyFromNowPlayingItem({
          episodeGuid: selectedEpisode.guid,
          podcastFeedUrl: selectedEpisode.feedUrl,
          episodeMediaUrl: selectedEpisode.mediaUrl,
        })

        console.log(`[AdSegments] Loading for episode: ${episodeKey}`)

        const adSegments = await fixtureAdSegmentProvider.fetchAdSegments(episodeKey)
        const merged = mergeAdSegments(adSegments)

        setMergedSegments(merged)
        console.log(`[AdSegments] Loaded ${adSegments.length} ad segments (merged to ${merged.length})`)
        console.log('[AdSegments] Merged segments:', merged)

        // Reset skip state
        setLastSkippedSegmentId(null)
        setLastSkipAtMs(0)
        setCurrentAdSegmentId(null)
        setSkipLog([])
      } catch (error) {
        console.error('[AdSegments] Failed to load:', error)
        setMergedSegments([])
      }
    }

    loadAdSegments()
  }, [selectedEpisode])

  // Handle time updates for auto-skip
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => {
      const currentTimeSeconds = audio.currentTime
      setCurrentTime(currentTimeSeconds)

      if (!skipAdsEnabled) {
        // Update current ad segment ID even when skip is disabled
        const adSegment = findAdSegmentAtTime(mergedSegments, currentTimeSeconds)
        const newAdSegmentId = adSegment
          ? `${adSegment.startTime}-${adSegment.endTime}`
          : null
        setCurrentAdSegmentId(newAdSegmentId)
        return
      }

      // Find ad segment at current time
      const adSegment = findAdSegmentAtTime(mergedSegments, currentTimeSeconds)
      const previousAdSegmentId = currentAdSegmentId
      const newAdSegmentId = adSegment ? `${adSegment.startTime}-${adSegment.endTime}` : null

      setCurrentAdSegmentId(newAdSegmentId)

      if (!adSegment) return

      // Determine if we should skip
      const isNewAdEntry = newAdSegmentId !== previousAdSegmentId
      const isReEntryAfterDebounce =
        newAdSegmentId === lastSkippedSegmentId && Date.now() - lastSkipAtMs > SKIP_DEBOUNCE_MS

      const shouldSkip = isNewAdEntry || isReEntryAfterDebounce

      if (shouldSkip) {
        const skipToTime = adSegment.endTime
        const logMessage = `[AdSkip] ${new Date().toLocaleTimeString()} - Skipping ad segment [${adSegment.startTime.toFixed(
          1
        )}s - ${adSegment.endTime.toFixed(1)}s] → seeking to ${skipToTime.toFixed(1)}s`

        console.log(logMessage)
        setSkipLog((prev) => [logMessage, ...prev].slice(0, 10)) // Keep last 10 logs

        audio.currentTime = skipToTime
        setLastSkippedSegmentId(newAdSegmentId)
        setLastSkipAtMs(Date.now())
      }
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    return () => audio.removeEventListener('timeupdate', handleTimeUpdate)
  }, [skipAdsEnabled, mergedSegments, currentAdSegmentId, lastSkippedSegmentId, lastSkipAtMs])

  const handlePlayPause = () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.pause()
    } else {
      audio.play()
    }
    setIsPlaying(!isPlaying)
  }

  const handleSeek = (time: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = time
  }

  const handleLoadedMetadata = () => {
    const audio = audioRef.current
    if (!audio) return
    setDuration(audio.duration)
  }

  const currentAdSegment = findAdSegmentAtTime(mergedSegments, currentTime)

  return (
    <div style={{
      padding: '20px',
      fontFamily: 'sans-serif',
      maxWidth: '1200px',
      margin: '0 auto',
      minHeight: '100vh',
      overflow: 'auto',
      height: '100%'
    }}>
      <h1 style={{ marginBottom: '10px', fontSize: '24px', color: '#CCC' }}>Podcast Ad Auto-Skip - Playback Test</h1>
      <p style={{ marginBottom: '20px', color: '#a8a8a8ff', fontSize: '14px' }}>
        Test the auto-skip functionality with real MP3 files and ad timecodes
      </p>

      {/* Episode Selector */}
      <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#e8f4f8', borderRadius: '8px', border: '1px solid #0070f3' }}>
        <h2 style={{ marginBottom: '10px', fontSize: '18px', color: '#000' }}>Select Test Episode</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          {testEpisodes.map((ep) => (
            <button
              key={ep.id}
              onClick={() => setSelectedEpisode(ep)}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                cursor: 'pointer',
                backgroundColor: selectedEpisode.id === ep.id ? '#0070f3' : '#fff',
                color: selectedEpisode.id === ep.id ? '#fff' : '#000',
                border: '2px solid #0070f3',
                borderRadius: '5px',
                fontWeight: selectedEpisode.id === ep.id ? 'bold' : 'normal',
              }}
            >
              {ep.name}
            </button>
          ))}
        </div>
      </div>

      {/* Audio Player */}
      <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#fff', border: '2px solid #333', borderRadius: '8px' }}>
        <h2 style={{ marginBottom: '12px', fontSize: '18px', color: '#000' }}>{selectedEpisode.name}</h2>

        <audio
          ref={audioRef}
          src={selectedEpisode.localMp3}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />

        {/* Playback Controls */}
        <div style={{ marginBottom: '15px' }}>
          <button
            onClick={handlePlayPause}
            style={{
              padding: '10px 30px',
              fontSize: '16px',
              cursor: 'pointer',
              backgroundColor: '#0070f3',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              marginRight: '10px',
            }}
          >
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>

          <button
            onClick={() => setSkipAdsEnabled(!skipAdsEnabled)}
            style={{
              padding: '10px 30px',
              fontSize: '16px',
              cursor: 'pointer',
              backgroundColor: skipAdsEnabled ? '#10b981' : '#6b7280',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
            }}
          >
            Skip Ads: {skipAdsEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Time Display */}
        <div style={{ marginBottom: '12px', fontSize: '16px', color: '#000' }}>
          <strong>Time:</strong> {formatTime(currentTime)} / {formatTime(duration)}
          {currentAdSegment && (
            <span
              style={{
                marginLeft: '20px',
                padding: '5px 10px',
                backgroundColor: skipAdsEnabled ? '#fee' : '#fff3cd',
                color: skipAdsEnabled ? '#c00' : '#856404',
                borderRadius: '3px',
                fontSize: '14px',
                fontWeight: 'bold',
                border: skipAdsEnabled ? '1px solid #c00' : '1px solid #856404',
              }}
            >
              {skipAdsEnabled ? '⚠️ IN AD - SKIPPING' : '⚠️ IN AD SEGMENT'}
            </span>
          )}
        </div>

        {/* Progress Bar */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '60px',
            backgroundColor: '#e0e0e0',
            borderRadius: '5px',
            overflow: 'hidden',
            cursor: 'pointer',
          }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const clickX = e.clientX - rect.left
            const seekTime = (clickX / rect.width) * duration
            handleSeek(seekTime)
          }}
        >
          {/* Ad Segments Overlay */}
          {mergedSegments.map((seg, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: `${(seg.startTime / duration) * 100}%`,
                width: `${((seg.endTime - seg.startTime) / duration) * 100}%`,
                height: '100%',
                backgroundColor: 'rgba(255, 0, 0, 0.3)',
                border: '1px solid #c00',
              }}
              title={`Ad: ${formatTime(seg.startTime)} - ${formatTime(seg.endTime)}`}
            />
          ))}

          {/* Current Position */}
          <div
            style={{
              position: 'absolute',
              left: `${(currentTime / duration) * 100}%`,
              width: '3px',
              height: '100%',
              backgroundColor: '#0070f3',
            }}
          />
        </div>

        {/* Quick Seek Buttons */}
        <div style={{ marginTop: '12px', display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          <button onClick={() => handleSeek(0)} style={quickSeekButtonStyle}>
            Start (0:00)
          </button>
          {selectedEpisode.expectedAds.map((ad, idx) => (
            <button
              key={idx}
              onClick={() => handleSeek(ad.start - 5)}
              style={quickSeekButtonStyle}
            >
              Ad #{idx + 1} ({formatTime(ad.start - 5)})
            </button>
          ))}
        </div>
      </div>

      {/* Two Column Layout for Info Sections */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
        {/* Ad Segments Info */}
        <div style={{ padding: '15px', backgroundColor: '#fff9e6', borderRadius: '8px', border: '1px solid #d4a017' }}>
          <h3 style={{ marginBottom: '12px', fontSize: '16px', color: '#000' }}>
            Ad Segments: {mergedSegments.length} loaded
          </h3>
          {selectedEpisode.expectedAds.map((ad, idx) => (
            <div
              key={idx}
              style={{
                padding: '8px',
                marginBottom: '8px',
                backgroundColor: '#fff',
                borderRadius: '5px',
                border: '1px solid #333',
              }}
            >
              <strong style={{ color: '#000' }}>Ad #{idx + 1}:</strong> <span style={{ color: '#333' }}>{ad.desc}</span>
              <br />
              <span style={{ fontSize: '12px', color: '#555' }}>
                {ad.start}s → {ad.end}s ({ad.end - ad.start} seconds)
              </span>
            </div>
          ))}
        </div>

        {/* Skip Log */}
        <div style={{ padding: '15px', backgroundColor: '#e6f7ff', borderRadius: '8px', border: '1px solid #0070f3' }}>
          <h3 style={{ marginBottom: '12px', fontSize: '16px', color: '#000' }}>Skip Log (Last 10 actions)</h3>
          {skipLog.length === 0 ? (
            <p style={{ color: '#333', fontStyle: 'italic', fontSize: '14px' }}>
              No skips yet. {skipAdsEnabled ? 'Play the episode to see auto-skip in action.' : 'Enable "Skip Ads" and play to see skips.'}
            </p>
          ) : (
            <div
              style={{
                backgroundColor: '#fff',
                padding: '10px',
                borderRadius: '5px',
                maxHeight: '250px',
                overflowY: 'auto',
                fontSize: '12px',
                border: '1px solid #333',
              }}
            >
              {skipLog.map((log, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '5px',
                    borderBottom: idx < skipLog.length - 1 ? '1px solid #ddd' : 'none',
                    color: '#059669',
                    fontWeight: '500',
                  }}
                >
                  {log}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Testing Instructions */}
      <div style={{ padding: '15px', backgroundColor: '#f0f0f0', borderRadius: '8px', border: '1px solid #666' }}>
        <h3 style={{ marginBottom: '12px', fontSize: '16px', color: '#000' }}>Testing Instructions</h3>
        <ol style={{ lineHeight: '1.8', paddingLeft: '20px', color: '#000' }}>
          <li>
            <strong style={{ color: '#000' }}>Test Pre-roll Skip:</strong> <span style={{ color: '#333' }}>Click "Start (0:00)" then Play. The player should
            automatically skip to after the first ad.</span>
          </li>
          <li>
            <strong style={{ color: '#000' }}>Test Mid-roll Skip:</strong> <span style={{ color: '#333' }}>Click "Ad #2" or "Ad #3" to jump near those ads,
            then Play. Should auto-skip each ad.</span>
          </li>
          <li>
            <strong style={{ color: '#000' }}>Test Re-entry:</strong> <span style={{ color: '#333' }}>Let an ad skip, then manually click/drag to go back
            into the ad. Should skip again.</span>
          </li>
          <li>
            <strong style={{ color: '#000' }}>Test Toggle OFF:</strong> <span style={{ color: '#333' }}>Turn "Skip Ads" OFF, then play through an ad. Should
            NOT skip (but ad will be highlighted in yellow).</span>
          </li>
          <li>
            <strong style={{ color: '#000' }}>Test All Episodes:</strong> <span style={{ color: '#333' }}>Switch between the three test episodes to verify
            all ad timecodes work correctly.</span>
          </li>
        </ol>
      </div>
    </div>
  )
}

const quickSeekButtonStyle = {
  padding: '8px 12px',
  fontSize: '13px',
  cursor: 'pointer',
  backgroundColor: '#fff',
  color: '#000',
  border: '2px solid #333',
  borderRadius: '4px',
  fontWeight: '500',
}

export default TestAdSkip
