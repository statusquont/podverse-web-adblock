import { useState } from 'react'
import { extractEpisodeKeyFromNowPlayingItem } from '~/services/adSegments/adSegmentIdentity'
import { fixtureAdSegmentProvider } from '~/services/adSegments/adSegmentFixtureProvider'
import { mergeAdSegments } from '~/services/adSegments/adSegmentMerge'

const TestAdSegments = () => {
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testEpisode1 = async () => {
    setLoading(true)
    try {
      const testEpisode = {
        episodeGuid: 'ec8b4655-cb61-4d69-87ee-dbdba77c0a62',
        podcastFeedUrl: 'https://feeds.fountain.fm/UZSKQcrOnhqYS1JopxGg',
        episodeMediaUrl:
          'https://feeds.fountain.fm/UZSKQcrOnhqYS1JopxGg/items/RpJavE7EEgZNW5hpgUDJ/files/AUDIO---DEFAULT---dcfdc6d6-489e-4ac7-b9a4-5629cc632395.mp3',
      }

      const episodeKey = extractEpisodeKeyFromNowPlayingItem(testEpisode)
      console.log('Episode Key:', episodeKey)

      const adSegments = await fixtureAdSegmentProvider.fetchAdSegments(episodeKey)
      console.log('Ad Segments:', adSegments)

      const mergedSegments = mergeAdSegments(adSegments)
      console.log('Merged Ad Segments:', mergedSegments)

      setResults({
        episodeKey,
        adSegments,
        mergedSegments,
        testName: 'Test 1: What Bitcoin Did (Plain GUID)',
      })
    } catch (error) {
      console.error('Error:', error)
      setResults({ error: error.message })
    }
    setLoading(false)
  }

  const testEpisode2 = async () => {
    setLoading(true)
    try {
      const testEpisode = {
        episodeGuid: '2d4217bb-799b-4192-a559-348e82e2ea0e',
        podcastFeedUrl: 'https://feeds.fountain.fm/ZwwaDULvAj0yZvJ5kdB9/',
        episodeMediaUrl:
          'https://feeds.fountain.fm/ZwwaDULvAj0yZvJ5kdB9/items/oQBhreJIa5P98Zh0AUmh/files/AUDIO---DEFAULT---34eb3a45-d135-453e-a790-58a744da35ba.mp3',
      }

      const episodeKey = extractEpisodeKeyFromNowPlayingItem(testEpisode)
      console.log('Episode Key:', episodeKey)

      const adSegments = await fixtureAdSegmentProvider.fetchAdSegments(episodeKey)
      console.log('Ad Segments:', adSegments)

      const mergedSegments = mergeAdSegments(adSegments)
      console.log('Merged Ad Segments:', mergedSegments)

      setResults({
        episodeKey,
        adSegments,
        mergedSegments,
        testName: 'Test 2: TFTC (Plain GUID)',
      })
    } catch (error) {
      console.error('Error:', error)
      setResults({ error: error.message })
    }
    setLoading(false)
  }

  const testEpisode3 = async () => {
    setLoading(true)
    try {
      const testEpisode = {
        episodeGuid: '<![CDATA[ b47746b8-daa3-11f0-b08a-233a79f7667c ]]>',
        podcastFeedUrl: 'https://feeds.megaphone.fm/PPLLC8974708240',
        episodeMediaUrl:
          'https://www.podtrac.com/pts/redirect.mp3/pdst.fm/e/traffic.megaphone.fm/PPLLC1896786790.mp3',
      }

      const episodeKey = extractEpisodeKeyFromNowPlayingItem(testEpisode)
      console.log('Episode Key (CDATA normalized):', episodeKey)

      const adSegments = await fixtureAdSegmentProvider.fetchAdSegments(episodeKey)
      console.log('Ad Segments:', adSegments)

      const mergedSegments = mergeAdSegments(adSegments)
      console.log('Merged Ad Segments:', mergedSegments)

      setResults({
        episodeKey,
        adSegments,
        mergedSegments,
        testName: 'Test 3: TIP (CDATA-wrapped GUID)',
      })
    } catch (error) {
      console.error('Error:', error)
      setResults({ error: error.message })
    }
    setLoading(false)
  }

  return (
    <div style={{ padding: '40px', fontFamily: 'monospace', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '30px' }}>Podcast Ad-Blocking POC - Test Page</h1>

      <div style={{ marginBottom: '30px' }}>
        <h2>Test Episodes</h2>
        <p>Click a button to test ad segment loading. Check the browser console for detailed logs.</p>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px' }}>
        <button
          onClick={testEpisode1}
          disabled={loading}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            cursor: loading ? 'not-allowed' : 'pointer',
            backgroundColor: '#0070f3',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
          }}
        >
          Test 1: What Bitcoin Did
        </button>

        <button
          onClick={testEpisode2}
          disabled={loading}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            cursor: loading ? 'not-allowed' : 'pointer',
            backgroundColor: '#0070f3',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
          }}
        >
          Test 2: TFTC
        </button>

        <button
          onClick={testEpisode3}
          disabled={loading}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            cursor: loading ? 'not-allowed' : 'pointer',
            backgroundColor: '#f59e0b',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
          }}
        >
          Test 3: TIP (CDATA)
        </button>
      </div>

      {loading && (
        <div style={{ padding: '20px', backgroundColor: '#f0f0f0', borderRadius: '5px' }}>
          Loading...
        </div>
      )}

      {results && !results.error && (
        <div style={{ backgroundColor: '#f0f0f0', padding: '20px', borderRadius: '5px' }}>
          <h3>{results.testName}</h3>

          <div style={{ marginTop: '20px' }}>
            <h4>Episode Key:</h4>
            <pre
              style={{
                backgroundColor: '#fff',
                padding: '10px',
                borderRadius: '3px',
                overflow: 'auto',
              }}
            >
              {results.episodeKey}
            </pre>
          </div>

          <div style={{ marginTop: '20px' }}>
            <h4>Ad Segments Loaded: {results.adSegments.length}</h4>
            <pre
              style={{
                backgroundColor: '#fff',
                padding: '10px',
                borderRadius: '3px',
                overflow: 'auto',
                maxHeight: '300px',
              }}
            >
              {JSON.stringify(results.adSegments, null, 2)}
            </pre>
          </div>

          <div style={{ marginTop: '20px' }}>
            <h4>Merged Segments: {results.mergedSegments.length}</h4>
            <pre
              style={{
                backgroundColor: '#fff',
                padding: '10px',
                borderRadius: '3px',
                overflow: 'auto',
                maxHeight: '300px',
              }}
            >
              {JSON.stringify(results.mergedSegments, null, 2)}
            </pre>
          </div>

          {results.adSegments.length === 3 && results.mergedSegments.length === 3 && (
            <div
              style={{
                marginTop: '20px',
                padding: '15px',
                backgroundColor: '#10b981',
                color: 'white',
                borderRadius: '5px',
                fontWeight: 'bold',
              }}
            >
              ✅ SUCCESS: All 3 ad segments loaded and merged correctly!
            </div>
          )}
        </div>
      )}

      {results?.error && (
        <div
          style={{
            backgroundColor: '#fee',
            padding: '20px',
            borderRadius: '5px',
            color: '#c00',
          }}
        >
          <h3>Error</h3>
          <pre>{results.error}</pre>
        </div>
      )}

      <div style={{ marginTop: '50px', borderTop: '1px solid #ccc', paddingTop: '30px' }}>
        <h2>Test MP3 Files</h2>
        <p>Verify the MP3 files are accessible:</p>
        <ul>
          <li>
            <a
              href="/test-podcasts/AUDIO---DEFAULT---dcfdc6d6-489e-4ac7-b9a4-5629cc632395.mp3"
              target="_blank"
              rel="noopener noreferrer"
            >
              Test 1 MP3: AUDIO---DEFAULT---dcfdc6d6-489e-4ac7-b9a4-5629cc632395.mp3
            </a>
          </li>
          <li>
            <a
              href="/test-podcasts/AUDIO---DEFAULT---34eb3a45-d135-453e-a790-58a744da35ba.mp3"
              target="_blank"
              rel="noopener noreferrer"
            >
              Test 2 MP3: AUDIO---DEFAULT---34eb3a45-d135-453e-a790-58a744da35ba.mp3
            </a>
          </li>
          <li>
            <a href="/test-podcasts/PPLLC1896786790.mp3" target="_blank" rel="noopener noreferrer">
              Test 3 MP3: PPLLC1896786790.mp3
            </a>
          </li>
        </ul>
      </div>

      <div style={{ marginTop: '30px', backgroundColor: '#fffbeb', padding: '20px', borderRadius: '5px' }}>
        <h3>Expected Results</h3>
        <ul>
          <li>
            <strong>Test 1 (What Bitcoin Did):</strong> Should load 3 ad segments
            <ul>
              <li>Pre-roll: 2s → 60s (00:00:02 - 00:01:00)</li>
              <li>Mid-roll #1: 669s → 815s (00:11:09 - 00:13:35)</li>
              <li>Mid-roll #2: 2263s → 2403s (00:37:43 - 00:40:03)</li>
            </ul>
          </li>
          <li>
            <strong>Test 2 (TFTC):</strong> Should load 3 ad segments
            <ul>
              <li>Pre-roll: 3s → 31s (00:00:03 - 00:00:31)</li>
              <li>Mid-roll #1: 1632s → 1759s (00:27:12 - 00:29:19)</li>
              <li>Mid-roll #2: 2569s → 2689s (00:42:49 - 00:44:49)</li>
            </ul>
          </li>
          <li>
            <strong>Test 3 (TIP - CDATA):</strong> Should load 3 ad segments with CDATA-normalized GUID
            <ul>
              <li>Pre-roll: 50s → 88s (00:00:50 - 00:01:28)</li>
              <li>Mid-roll #1: 963s → 1196s (00:16:03 - 00:19:56)</li>
              <li>Mid-roll #2: 1922s → 2133s (00:32:02 - 00:35:33)</li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default TestAdSegments
