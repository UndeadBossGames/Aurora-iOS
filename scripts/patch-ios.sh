#!/usr/bin/env bash
# Runs on macOS (GitHub Actions) right after `npx cap add ios`.
# Adds what Aurora needs on top of Capacitor's stock iOS project.
set -euo pipefail
cd "$(dirname "$0")/.."
APP=ios/App/App
PLIST="$APP/Info.plist"
PB=/usr/libexec/PlistBuddy
set_key() { $PB -c "Delete :$1" "$PLIST" >/dev/null 2>&1 || true; $PB -c "Add :$1 $2 $3" "$PLIST"; }

# Name on the home screen
set_key CFBundleDisplayName string Aurora
# Music keeps playing with the screen locked or in another app
$PB -c "Delete :UIBackgroundModes" "$PLIST" >/dev/null 2>&1 || true
$PB -c "Add :UIBackgroundModes array" "$PLIST"
$PB -c "Add :UIBackgroundModes:0 string audio" "$PLIST"
# Play music as plain stereo: ask iOS (18+) not to add its own spatial audio / head tracking,
# which made the sound drift between ears as the phone moved
set_key AVGameBypassSystemSpatialAudio bool true
# Identify a song listens through the microphone
plutil -replace NSMicrophoneUsageDescription -string "Aurora listens for a few seconds to identify the song playing around you." "$PLIST"
# Aurora's folder shows up in iTunes/Finder File Sharing and in the Files app
set_key UIFileSharingEnabled bool true
set_key LSSupportsOpeningDocumentsInPlace bool true
# Light status bar on the dark UI
set_key UIStatusBarStyle string UIStatusBarStyleLightContent
set_key UIViewControllerBasedStatusBarAppearance bool false
set_key ITSAppUsesNonExemptEncryption bool false
# Phone layout is portrait
$PB -c "Delete :UISupportedInterfaceOrientations" "$PLIST" >/dev/null 2>&1 || true
$PB -c "Add :UISupportedInterfaceOrientations array" "$PLIST"
$PB -c "Add :UISupportedInterfaceOrientations:0 string UIInterfaceOrientationPortrait" "$PLIST"

# aurora:// links (Shortcuts / share sheet -> "download this link in Aurora")
$PB -c "Delete :CFBundleURLTypes" "$PLIST" >/dev/null 2>&1 || true
$PB -c "Add :CFBundleURLTypes array" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0 dict" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLName string com.undeadbossgames.aurora" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string aurora" "$PLIST"

# Aurora's own view controller (registers the native downloader plugin)
STORY="$APP/Base.lproj/Main.storyboard"
sed -i '' 's/customClass="CAPBridgeViewController" customModule="Capacitor"/customClass="AuroraViewController" customModule="App" customModuleProvider="target"/' "$STORY"
grep -q 'customClass="AuroraViewController"' "$STORY" || { echo "patch-ios: could not set AuroraViewController in Main.storyboard" >&2; grep -n customClass "$STORY" >&2; exit 1; }

# native sources, the Python engine and its packages
cp ios-native/AuroraPython.h ios-native/AuroraPython.m ios-native/AuroraDLPlugin.swift ios-native/FastFetch.swift ios-native/SilenceTrim.swift ios-native/AuroraAudioPlugin.swift ios-native/SoundFX.swift ios-native/AuroraViewController.swift ios-native/App-Bridging-Header.h "$APP/"
rm -rf "$APP/aurora_app" "$APP/app_packages"
mkdir -p "$APP/aurora_app"
cp ios-native/app/*.py "$APP/aurora_app/"
cp -R build-py/app_packages "$APP/app_packages"
rm -rf ios/App/Python.xcframework
cp -R build-py/Python.xcframework ios/App/Python.xcframework

# Copy songs from a PC on the same Wi-Fi (plain http to a local address)
$PB -c "Delete :NSAppTransportSecurity" "$PLIST" >/dev/null 2>&1 || true
$PB -c "Add :NSAppTransportSecurity dict" "$PLIST"
$PB -c "Add :NSAppTransportSecurity:NSAllowsLocalNetworking bool true" "$PLIST"
$PB -c "Add :NSAppTransportSecurity:NSAllowsArbitraryLoads bool true" "$PLIST"
plutil -replace NSLocalNetworkUsageDescription -string "Aurora copies songs from your PC over Wi-Fi when both are on the same network." "$PLIST"

# Background audio needs the "playback" audio session
DELEGATE="$APP/AppDelegate.swift"
if ! grep -q AVAudioSession "$DELEGATE"; then
  perl -0pi -e 's/import UIKit\n/import UIKit\nimport AVFoundation\n/' "$DELEGATE"
  # (category only: the session is activated when music actually starts, so opening Aurora doesn't stop other apps' audio)
  perl -0pi -e 's/(didFinishLaunchingWithOptions[^{]*\{\n)/$1        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, policy: .longFormAudio)\n/' "$DELEGATE"
fi
grep -q 'setCategory(.playback' "$DELEGATE" || { echo "patch-ios: could not add the audio session to AppDelegate.swift" >&2; exit 1; }

# Videos (MP4/MOV) stream in pieces instead of being read whole on the main thread
python3 ios-native/patch-asset-handler.py node_modules/@capacitor/ios/Capacitor/Capacitor/WebViewAssetHandler.swift
grep -q AuroraMediaStreamer node_modules/@capacitor/ios/Capacitor/Capacitor/WebViewAssetHandler.swift || { echo "patch-ios: could not patch the asset handler" >&2; exit 1; }

# Alternate app icons (Settings > Personalize > App icon): one single-size icon set each.
# add-native.rb turns on "include all app icon assets" so iOS can switch to them.
for f in assets/icons/*.png; do
  name="AppIcon-$(basename "$f" .png)"
  dir="$APP/Assets.xcassets/$name.appiconset"
  mkdir -p "$dir"
  cp "$f" "$dir/icon.png"
  printf '{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > "$dir/Contents.json"
done

# Tell iOS which alternate icons exist (without this, "change app icon" says it isn't supported)
$PB -c "Delete :CFBundleIcons" "$PLIST" >/dev/null 2>&1 || true
$PB -c "Add :CFBundleIcons dict" "$PLIST"
$PB -c "Add :CFBundleIcons:CFBundlePrimaryIcon dict" "$PLIST"
$PB -c "Add :CFBundleIcons:CFBundlePrimaryIcon:CFBundleIconName string AppIcon" "$PLIST"
$PB -c "Add :CFBundleIcons:CFBundleAlternateIcons dict" "$PLIST"
for f in assets/icons/*.png; do
  name="AppIcon-$(basename "$f" .png)"
  $PB -c "Add :CFBundleIcons:CFBundleAlternateIcons:$name dict" "$PLIST"
  $PB -c "Add :CFBundleIcons:CFBundleAlternateIcons:$name:CFBundleIconName string $name" "$PLIST"
done

# App icon and launch screen
ICONSET="$APP/Assets.xcassets/AppIcon.appiconset"
for f in "$ICONSET"/*.png; do cp assets/AppIcon-1024.png "$f"; done
SPLASH="$APP/Assets.xcassets/Splash.imageset"
if [ -d "$SPLASH" ]; then for f in "$SPLASH"/*.png; do cp assets/splash-2732.png "$f"; done; fi

echo "patch-ios: done"
$PB -c Print "$PLIST" | head -60
