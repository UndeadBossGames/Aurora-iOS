## v1.8.6
- **App icon switching rebuilt (pure Asset Catalog + never hangs):** switched all 70 alternate icons to pure Xcode Asset Catalog sets (`Assets.xcassets` → `Assets.car`) with zero manual `Info.plist` overrides so Xcode emits the canonical `CFBundleIcons` and `CFBundleIcons~ipad` dictionaries expected by modern iOS (including iOS 26/27+).
- **No more silent taps:** added a single-shot native resolve guard + 6-second watchdog timeout in `AuroraAudioPlugin.setIcon`, silent-switch detection (`alternateIconName` verification), dynamic Capacitor plugin lookup, an 8-second JS timeout with `try/finally` so the picker can never get stuck busy, immediate `"Switching to …"` feedback, and a **Copy details** button on any error card.
- **20 new Home Screen icons (71 total!):** Obsidian, Cyber, Sakura, Emerald, Cobalt, Copper, Hologram, Synthwave, Velvet, Prism, Glitch, Jade, Flame, Frost, Nebula, Chrome, Studio, Orbit, Vibe, and Spectrum — rendered with crisp anti-aliased SDF curves, smooth gradients, radial glow, and drop shadows, plus **All / New / Dark / Vibrant / Minimal** filter chips.
- **Bigger Store personalization:** 6 new one-tap Looks (29 total: Spotify Obsidian, Cyberpunk, Rose Gold, Arctic Glass, Synthwave 84, Espresso Lounge), 6 new themes, 8 new accents, 6 new backgrounds, plus new Style options (**Floating pill tab bar**, **Ambient card glow**, **Now Playing cover shadow**, and **Lyrics style**).
- **CI self-test verification:** Simulator self-test and release build now verify `CFBundlePrimaryIcon`, `CFBundleIcons~ipad`, all 70 alternate icon entries, and compiled `Assets.car` size.

## v1.8.5
- **App icon switching fix:** restored `CFBundlePrimaryIcon` inside `CFBundleIcons` and mirrored all alternate icons to `CFBundleIcons~ipad` for Capacitor's Universal target, added bundle file presence checks and transient-error retries (`NSPOSIXErrorDomain 35` / `NSCocoaErrorDomain 3072`), and tightened CI verification for every `@2x`/`@3x` icon file.
- **New App Icon picker:** live mini iPhone Home Screen preview card, quick search across all 51 icons, busy pulse & double-tap guard, and an inline error card if iOS ever refuses a switch.
- **Visual polish:** theme-aware translucent Home header and tab bar, tactile `:active` press feedback on cards/rows/shortcuts/buttons, subtle hairline borders on album art and mini player, layered ambient Now Playing glow, expanding scrub bar, and a smooth vertical fade mask on inline lyrics.

## v1.8.4
- **App icon switching fixed:** icons are now built into the app the way iOS expects (separate icon files listed in Info.plist), so tapping an icon in Store > App icon really changes it. If iOS ever refuses, the message now says why.
- **25 more app icons (51 in all):** vinyl, gold record, headphones, moon, sunbeam, bolt, heart, star, pulse, summit, cassette, sunrise and more, plus a **Surprise me** button.
- **More to customize in the Store:** 9 new one-tap Looks (23 total), new Style options (active tab pill/dot, song rows as cards or glass, Now Playing cover size, centered text, song-name size, progress knob, accent ring, see-through tab bar, highlight on the playing row), 16 more accent colors and 10 more backgrounds.

## v1.8.3
- **Videos start fast:** MP4/MOV files now stream to the player in small pieces instead of being loaded whole, so videos start quickly and play reliably, including big files.
- **Change the app icon on any iPhone:** all alternate icons are now registered with iOS, and the icon picker is always shown with a clear message if iOS refuses.
- **Smoother swipes and transitions:** the side menu follows your finger, swiping from the left edge goes back with the page sliding along, the full-screen player and menus follow your finger as you drag them down, and pages slide or fade in.

## 1.8.2

- **Equalizer fixes for AirPods and every output**: the audio tap now attaches even when a file's tracks load late, supports 16-bit audio, and the Sound page shows a live status line (it says when your music is really being shaped). Videos get the same equalizer through Web Audio.
- **Format filter**: show only **M4A**, **MP4**, **MP3** (or any other type) in Your Library and in the Sort sheet of every playlist.
- **Fits your iPhone**: Aurora now detects your iPhone model, iOS version, notch or Dynamic Island, screen size and Low Power Mode, and adjusts. Older iPhones and Low Power Mode pause heavy effects; options your iOS can't do are hidden.
- **Works on older iOS**: every color-mix() rule now has a fallback, so Now Playing and headers look right on iOS 14 to 16.1. Store colors no longer depend on it.
- **Store**: 4 more Looks (OLED Black, Album Colors, Sakura, Retro Tape) and **My Looks** (save and restore your own). New Style options: cover filters, headings, chip shapes, play button shape, tab icon size, Now Playing background, text-only lists, motion (full/calm/off), haptics (on/light/off) and **Accent follows the album**.
- Theme files exported from the iPhone also carry the phone style; the PC app ignores that part and still reads the colors.

## 1.8.1

- **Looks**: a new Store tab with 10 one-tap styles (Midnight Glass, Neon Arcade, Vinyl Room, Pastel Pop, Terminal, Paper Minimal, Sunset Drive, Concert Poster, Ocean Calm, Compact Pro) that set accent, background, fonts, covers and effects together.
- **More Style options**: home card size, text size, progress bar style (thin, thick, gradient, rainbow), background styles (glow, gradient, moving aurora, dots), floating mini player, spinning vinyl and cover glow on Now Playing, accent outlines, cover shadows, hide Home chips.
- Default look is untouched until you change something.
- Aurora Wrapped card now sits under the Home header; the re-sign sheet tells you where its date came from.
- Fixes: preamp works with the equalizer off; Wrapped wording when plays have no dates; searches are only remembered when you actually typed one.

# Changelog

Every version is a git tag. To get an older build, download its .ipa from Releases.

## v1.8.0
- **Equalizer & Sound:** a 10-band equalizer with 25 presets (Bass Booster, Rock, Hip-Hop, Jazz, Vocal Booster, Night and more), a live curve, preamp, quick bass/treble/vocal boosts, left/right balance, mono audio, a volume leveler and playback speed. It runs in the native audio engine, so it works with the screen locked and through AirPods.
- **Albums & artists in the downloader:** in Search, switch YouTube results to Albums or Artists. Open an album to see every song (explicit ones marked) and download the whole album or single songs; open an artist for popular songs plus their albums, singles and EPs.
- **Re-sign countdown fixed:** it looks for the app's profile in more places, falls back to an estimate from when Aurora was installed instead of claiming it never expires, and has an "I just re-signed" button that restarts the 7-day timer.
- **Store, much bigger:** new App icon tab (26 home-screen icons), Colors (22 accents, 12 backgrounds, your own color picker), Style (cover shape, density, corners, tab bar, mini player, text weight, moving aurora, film grain and more), 20 fonts, and 18 more themes.
- **Artist profiles:** while a song plays, tap the artist (or "View artist") to open their full profile: popular songs, Show all songs, and every album, single and EP, each with a download button. Songs download as the official explicit version when there is one; your own songs by them are linked at the top.
- **Aurora Wrapped:** on command, pick a time span (this year, 6 months, 30 days or all time) and get a full-screen story of your listening: minutes, biggest day, top songs and artists, peak month, your music month by month, top genres, the hour you listen most and a listening personality (Night Owl, Loyalist, Shapeshifter...). Share it as a picture card. It's on Home and in the side menu.
- **Everything in order:** the side menu is now grouped (Your music, Get music, Make it yours, Account). AI DJ and Connected apps have their own pages and Sound & Equalizer sits next to Personalize, instead of being buried inside other screens.

## v1.7.0
- **Music like Spotify:** songs now play through iOS's own audio engine. They keep playing (and move on to the next song) with the app closed or the phone locked, the lock screen and Control Center show what's playing with cover art, and AirPods, headphone and lock-screen controls work: play, pause, skip, go back and scrub. Calls and Siri pause the music and it comes back after; unplugging headphones pauses it. The output device (AirPods, speakers, AirPlay) shows in the player, with iOS's own picker.
- **Live scrubbing:** drag the progress bar and hear the song as you move.
- **Downloads that work:** six different YouTube methods are tried in turn, the downloader updates itself and starts using the update right away, and when something really can't be downloaded you get a plain reason, Retry and the technical details.
- **New Downloader page:** paste chip, link preview with title and picture, Song or Video with quality, live download cards, failures explained, and everything you downloaded by day.
- **Real artists in search:** song results come from YouTube Music with artist, album, length and square art.
- **Re-sign countdown:** see exactly when Aurora needs re-signing with Sideloadly (Home, side menu, Settings), with optional reminders a day and 3 hours before.
- **AI DJ (opt in):** themed mixes from your library with a host who talks between songs, using the most natural voice on your iPhone or an ElevenLabs voice. Switch it up from Now Playing.
- **Personalize:** 10 home-screen icons, accent colors, backgrounds, Now Playing styles and which shelves Home shows.
- **Last.fm and stats.fm:** scrobble to Last.fm (also songs played with the app closed), and see your stats.fm top songs and artists with one-tap downloads.
- **Explicit:** an E marks explicit songs, and the explicit version is downloaded first.
- **Jam:** Listen Together rebuilt like Spotify's Jam: invite by link, QR code or code, a shared queue everyone adds to (with who added what), and the host can let others play, pause and skip.

## v1.6.0
- **Songs first:** online search shows the official songs (from YouTube Music) at the top, then videos, on both the Search tab and Discover.
- **Official song, not the music video:** saving a music video as a song now downloads the official release when one matches. Identify does the same.

## v1.5.0 — 2026-10-31
- **Identify a song**: hear music around you? Tap the **Identify** button on the Search page (or Create → Identify a song, or the side menu). Hold your iPhone near the music and Aurora listens for 10 seconds, then shows the song, artist, album and cover. **Download song** (.m4a) or **Download video** (.mp4) in one tap, play it if you already have it, or see more results. Every song you identify is saved in a list. iPhone asks once for the microphone
- Song recognition uses AudD. A few tries work without a key; for more, add your own free key (300 identifications) in Settings → Downloads → Song recognition
- **Creating playlists is easy now**:
  - **Create playlist** sits at the top of Your Library, at the end of "Your playlists" on Home, and first in the Create (+) menu
  - You name it, then a song picker opens right away with **all your downloads** (All / Songs / Videos / Favorites tabs and search). Tap songs to add them, tap again to take them out, then **Done**
  - Every playlist has a big **Add songs** button (plus Edit and Sort)
  - "Add to playlist" on any song → **New playlist** lets you name it too
- **A start-up animation**: the Aurora logo draws itself over drifting northern lights, picking up right where the iPhone's launch screen ends
- **Download queue, touched up**: All / Downloading / Done / Failed tabs with counts, Retry failed, and a **Recently downloaded** list (newest first, grouped by day, with Song/Video, file type, how long ago and one-tap play)
- **Fixed: the app sometimes flickered.** Background changes (downloads finishing, cover art being fixed, account sync) rebuilt the whole page. Now pages update off-screen and swap in when their pictures are ready, Your Library and playlist pages only redraw when something really changed, and cover-art fixes refresh the screen once per batch instead of once per song

## v1.4.0 — 2026-10-30
- **New iPhone layout**, modelled on the standard streaming-app design for iPhone:
  - **Tab bar** with Home, Search, Your Library, Store and Create (+).
  - **Home**: your avatar and All / Music / Videos / Friends filters on top, 8 quick shortcuts, then Jump back in, Recents, Your top mixes, Recommended Stations, albums featuring songs you like, your playlists, a big video card, recently added and your favorite artists.
  - **Search**: a white search box, browse tiles, Discover something new and Browse all. Searching gives live suggestions, results with add buttons, and recent searches you can remove or clear. One tap searches YouTube and SoundCloud.
  - **Your Library**: Playlists / Albums / Artists / Downloaded / Videos filters, sort (Recents, Recently added, Alphabetical, Creator), list or grid view, search, pins.
  - **Side menu**: tap your avatar (or swipe from the left edge) for your profile, Add profile, Listening stats, Recents, Your Updates, Aurora Account, Settings, friends' activity and Listen Together.
  - **Create menu**: Playlist, Listen Together, Download and Add from Files.
  - **Profile page** with a colored header, Edit, share your friend code, settings, your playlists (Manage, See all playlists) and recently played artists.
  - **Playlist and album pages**: big cover, colored header, find in playlist, sort, shuffle and a green play button, Add to this playlist, and recommended songs. Albums are now browsable.
  - **Artist pages**: a big header photo, Follow, Popular songs with your play counts, Popular Releases, Featuring, the artist's radio, Fans also like, Videos and About.
  - **Mini player** tinted with the album's color, showing where it's playing (This iPhone or AirPlay), with add-to-Favorites and play buttons and a thin progress line.
  - **Full-screen player**: "Playing from" header, big artwork (or the video), scrubber, shuffle and repeat, AirPlay picker, share and queue. Underneath it has a Lyrics preview, About the artist, Credits, Up next and More by the artist.
- **Lyrics**: synced lyrics that highlight as the song plays (tap a line to jump there), from the free LRCLIB lyrics database, saved for offline use.
- **Queue**: see Now playing, Next in queue (clear it or remove songs) and Next from the playlist. Swipe right on any song to add it to the queue.
- **Sleep timer** (5 minutes to 1 hour, or end of song) and **playback speed** (0.5× to 2×).
- **Song radio and mixes** made from your own library, plus **Listening stats** (minutes, plays, top artists and songs) and **Recents** by day.
- Song menus are now bottom sheets: Add to playlist, Favorites, queue, radio, Go to artist or album, Share, Credits, Edit, Delete.
- **Silent endings are cut automatically** from new downloads, so songs stop when the music stops. Settings → Downloads → Fix now cleans up songs you already have.
- **Proper cover art**: downloads get the official album cover (from Apple Music's catalog, or Deezer), plus the real song title, artist and album when the match is clear. When there's no official cover, the YouTube thumbnail is cleaned up: black bars and channel logos are cut off, and video frames are placed on a blurred square background. The lock screen, Control Center and every tile now show a clean square picture. Songs already in your library are fixed automatically in the background.
- **Search for any song from the Search tab**: below your own songs, results from YouTube or SoundCloud appear as you type. Tap one to download it as a song or as a video, with progress right on the row.
- **Tap a song to play it** everywhere (the classic layout needed a double tap).
- **Music keeps playing when you leave the app** or lock your iPhone, including music videos (iOS used to pause them). Lock screen and headphone controls (play/pause, next, previous, seek) keep working, songs keep advancing through the playlist, and the app picks up at the same spot when you come back.
- **Shuffle never repeats a song** within a round, not even a second copy of the same song. Turning shuffle on halfway only plays songs you haven't heard yet. With Repeat on, a new shuffled round starts, never with the song that just ended. With Repeat off, playback stops after every song has played once.
- **Songs and videos are sorted apart**: downloads now say what they are before and after downloading (Song · .m4a, or Video · .mp4). They're saved in separate Songs and Videos folders, and Your Library has **Songs** and **Videos** filters listing every file of that type. Every song shows its file type (M4A, MP3 or MP4). The iPhone can't create MP3 files, so songs downloaded on the phone are .m4a: the same sound in Apple's own format. Songs from your PC stay .mp3.
- **Sound drifting between your ears** (iOS Spatial Audio with head tracking): Aurora now asks iOS 18 and later to play plain stereo. If it still happens, the player's ⋯ menu → "Sound moving between ears?" shows the one setting to switch off.
- Prefer the old look? Settings → Appearance → iPhone layout → Classic.

## v1.3.0 — 2026-10-29
- **Much faster downloads**: the slow part was yt-dlp downloading in Python over a single connection (and YouTube throttles single connections). Now yt-dlp only finds the media and the app downloads it natively with iOS's own networking, in 4 MB pieces over up to 8 connections per file (video and audio at the same time), so downloads run at your full Wi-Fi or 5G speed. Shows live speed and time left. If a site doesn't allow it, Aurora falls back to the old way automatically
- **Aurora Account**: sign in with the same account name and password as on your PC (Search → Aurora Account, or the button on your profile). Your profile, Favorites, playlists and look come over to the iPhone, and stay in sync both ways
- **Songs from your PC**: the Account page lists every song on your PC that isn't on the iPhone yet. Download one or all, or turn on automatic downloads. Songs copy straight from the PC (full Wi-Fi speed on the same network) or download again from YouTube/SoundCloud when the PC is off
- End-to-end encrypted with a key made from your name and password; the password is never stored or sent. No password reset, so keep it safe

## v1.2.0 — 2026-10-28
- **Video Downloader on iPhone**: paste a link from YouTube, SoundCloud, Spotify, Vimeo, TikTok and 1000+ other sites and save it as video or music, right on the phone. yt-dlp runs inside the app (embedded Python), and best-quality videos are joined with iOS's own AVFoundation, so no computer is needed
- **Fast, uncapped downloads**: no speed limit, 8 parallel pieces per video, 5 downloads at once, and playlists are split so their songs download side by side. Downloads keep going for a while if you leave the app
- **Discover** works on iPhone too: search YouTube or SoundCloud, preview, and download
- **Listen Together on iPhone**: if you don't have the host's song, Aurora gets it straight from the host's PC or phone (over Wi-Fi when you're on the same network), or downloads it, and starts in sync
- **Wi-Fi fast path**: songs from a PC on the same Wi-Fi copy directly at full network speed (friends' libraries and Listen Together)
- **iOS polish**: haptic feedback, long-press menus, swipe from the left edge to go back, swipe gestures on the full-screen player, iOS-style action sheets, a tab bar that steps aside for the keyboard, and aurora:// links so Shortcuts and other apps can send a link to download
- Share sheet / Shortcuts: open `aurora://download?url=<link>` to start a download

## v1.1.0 — 2026-10-28
- **Friends' libraries**: open a friend's profile or library from the Friends page and download any of their songs straight to your iPhone (they need Aurora open on their PC or iPhone). Songs keep their title, artist, album and cover and go to Files → Aurora → Music → From friends
- **Share your library**: friends can browse and download songs from your iPhone too. Turn it off with "Let friends browse and download my songs" on the Friends page

## v1.0.1 — 2026-10-28
- "Choose from Files" no longer filters by file type, so every song in the Files app can be picked (non-media files are skipped)

## v1.0.0 — 2026-10-28
First release of Aurora for iPhone.
- Aurora's UI in a phone layout: bottom tabs (Home, Search, Library, Together, You), a mini player, a full-screen Now Playing view with swipe-down to close, and phone-sized menus and windows
- Background playback with lock-screen controls
- Songs belong to profiles, and **Transfer songs** copies or moves them between profiles (or shares them with everyone)
- Music comes in through iTunes File Sharing, the Files app, or Library → Add music; Aurora picks up new files when it opens
- Profiles, Favorites, playlists, Store themes and effects, profile customization, Friends and Listen Together
- Cloud build: GitHub Actions builds an unsigned .ipa on macOS for every tag, ready for Sideloadly
