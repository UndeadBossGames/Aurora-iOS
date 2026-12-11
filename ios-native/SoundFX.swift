// Aurora for iPhone: the equalizer and other sound settings.
// Every song that plays through the native engine gets an audio tap (MTAudioProcessingTap) that runs a
// 10-band equalizer, preamp, mono mix, left/right balance and a soft limiter on the decoded audio.
// The tap is always attached and does nothing while everything is off, so changes apply instantly.
import Foundation
import AVFoundation
import MediaToolbox

final class SoundConfig {
    let active: Bool
    let eqOn: Bool
    let gains: [Float]      // dB per band
    let preamp: Float       // linear
    let mono: Bool
    let left: Float
    let right: Float
    let limiter: Bool
    let version: Int
    init(on: Bool, gains: [Float], preampDb: Float, mono: Bool, balance: Float, limiter: Bool, version: Int) {
        self.gains = on ? gains : [Float](repeating: 0, count: 10)
        self.preamp = powf(10, preampDb / 20)
        self.mono = mono
        self.left = min(1, 1 - balance)
        self.right = min(1, 1 + balance)
        self.limiter = limiter
        self.version = version
        let eq = (on && gains.contains { abs($0) > 0.05 }) || abs(preampDb) > 0.05
        eqOn = on && gains.contains { abs($0) > 0.05 }
        active = eq || mono || abs(balance) > 0.01 || limiter
    }
}

final class SoundFX {
    static let shared = SoundFX()
    static let bands: [Float] = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
    private(set) var config = SoundConfig(on: false, gains: [Float](repeating: 0, count: 10), preampDb: 0, mono: false, balance: 0, limiter: false, version: 0)
    private var counter = 0

    // what the Sound page shows so you can see the equalizer is really touching the audio
    var attached = 0
    var attachFailed = 0
    var framesSeen: Int64 = 0
    var formatNote = ""

    func set(on: Bool, gains: [Float], preampDb: Float, mono: Bool, balance: Float, limiter: Bool) {
        counter += 1
        var g = gains
        while g.count < 10 { g.append(0) }
        config = SoundConfig(on: on, gains: Array(g.prefix(10)), preampDb: preampDb, mono: mono, balance: max(-1, min(1, balance)), limiter: limiter, version: counter)
    }

    func status() -> [String: Any] {
        return ["attached": attached, "failed": attachFailed, "frames": Int(framesSeen), "format": formatNote, "active": config.active]
    }

    /// Put the tap on a song before it plays. If the file's tracks aren't loaded yet, wait for them
    /// and attach a moment later (the song may already be playing: the tap still takes effect).
    func attach(_ item: AVPlayerItem) {
        let asset = item.asset
        if let track = asset.tracks(withMediaType: .audio).first { install(item, track); return }
        asset.loadValuesAsynchronously(forKeys: ["tracks"]) { [weak self, weak item] in
            DispatchQueue.main.async {
                guard let self = self, let item = item else { return }
                if let track = item.asset.tracks(withMediaType: .audio).first { self.install(item, track) } else { self.attachFailed += 1 }
            }
        }
    }

    private func install(_ item: AVPlayerItem, _ track: AVAssetTrack) {
        var cb = MTAudioProcessingTapCallbacks(
            version: kMTAudioProcessingTapCallbacksVersion_0,
            clientInfo: nil,
            init: { _, _, storageOut in
                storageOut.pointee = Unmanaged.passRetained(TapState()).toOpaque()
            },
            finalize: { tap in
                Unmanaged<TapState>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).release()
            },
            prepare: { tap, _, format in
                let st = Unmanaged<TapState>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).takeUnretainedValue()
                st.prepare(format.pointee)
            },
            unprepare: { _ in },
            process: { tap, frames, _, bufList, framesOut, flagsOut in
                let status = MTAudioProcessingTapGetSourceAudio(tap, frames, bufList, flagsOut, nil, framesOut)
                guard status == noErr else { return }
                let st = Unmanaged<TapState>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).takeUnretainedValue()
                st.process(bufList, Int(framesOut.pointee))
            })
        var tap: Unmanaged<MTAudioProcessingTap>?
        guard MTAudioProcessingTapCreate(kCFAllocatorDefault, &cb, kMTAudioProcessingTapCreationFlag_PostEffects, &tap) == noErr, let t = tap else { attachFailed += 1; return }
        let params = AVMutableAudioMixInputParameters(track: track)
        params.audioTapProcessor = t.takeRetainedValue()
        let mix = AVMutableAudioMix()
        mix.inputParameters = [params]
        item.audioMix = mix
        attached += 1
    }
}

private final class TapState {
    var rate: Float = 44100
    var interleaved = false
    var isFloat = true
    var usable = false
    var seen = -1
    // per channel, per band: 5 coefficients (b0 b1 b2 a1 a2) and 2 state values
    var coef = [Float](repeating: 0, count: 10 * 5)
    var z = [Float](repeating: 0, count: 2 * 10 * 2)

    func prepare(_ f: AudioStreamBasicDescription) {
        rate = Float(f.mSampleRate)
        interleaved = (f.mFormatFlags & kAudioFormatFlagIsNonInterleaved) == 0
        isFloat = (f.mFormatFlags & kAudioFormatFlagIsFloat) != 0
        let bits = Int(f.mBitsPerChannel)
        usable = f.mFormatID == kAudioFormatLinearPCM && ((isFloat && bits == 32) || (!isFloat && bits == 16))
        z = [Float](repeating: 0, count: 2 * 10 * 2)
        seen = -1
        let ch = Int(f.mChannelsPerFrame)
        SoundFX.shared.formatNote = "\(Int(rate)) Hz, \(ch) ch, \(isFloat ? "float" : "int")\(bits), \(interleaved ? "interleaved" : "planar")" + (usable ? "" : " (not supported)")
    }

    private func recalc(_ c: SoundConfig) {
        for b in 0..<10 {
            let g = c.gains[b]
            if abs(g) < 0.05 { coef[b * 5] = 1; for k in 1..<5 { coef[b * 5 + k] = 0 }; continue }
            let A = powf(10, g / 40)
            let w0 = 2 * Float.pi * min(SoundFX.bands[b], rate * 0.45) / rate
            let alpha = sinf(w0) / (2 * 1.41)
            let cw = cosf(w0)
            let a0 = 1 + alpha / A
            coef[b * 5 + 0] = (1 + alpha * A) / a0
            coef[b * 5 + 1] = (-2 * cw) / a0
            coef[b * 5 + 2] = (1 - alpha * A) / a0
            coef[b * 5 + 3] = (-2 * cw) / a0
            coef[b * 5 + 4] = (1 - alpha / A) / a0
        }
    }

    @inline(__always) private func filter(_ input: Float, _ ch: Int, _ c: SoundConfig) -> Float {
        var x = input
        for b in 0..<10 where abs(c.gains[b]) > 0.05 {
            let o = b * 5, zi = (ch * 10 + b) * 2
            let y = coef[o] * x + z[zi]
            z[zi] = coef[o + 1] * x - coef[o + 3] * y + z[zi + 1]
            z[zi + 1] = coef[o + 2] * x - coef[o + 4] * y
            x = y
        }
        return x
    }

    @inline(__always) private func shape(_ v: Float, _ limiter: Bool) -> Float {
        if v.isNaN { return 0 }
        if limiter {
            let a = abs(v)
            if a > 0.8 { return (v < 0 ? -1 : 1) * (0.8 + 0.2 * tanhf((a - 0.8) / 0.2)) }
            return v
        }
        return max(-1, min(1, v))
    }

    func process(_ list: UnsafeMutablePointer<AudioBufferList>, _ frames: Int) {
        let c = SoundFX.shared.config
        guard usable, c.active, frames > 0 else { return }
        if seen != c.version { recalc(c); seen = c.version }
        let abl = UnsafeMutableAudioBufferListPointer(list)
        var f0: UnsafeMutablePointer<Float>? = nil, f1: UnsafeMutablePointer<Float>? = nil
        var i0: UnsafeMutablePointer<Int16>? = nil, i1: UnsafeMutablePointer<Int16>? = nil
        var stride = 1
        if interleaved {
            guard abl.count >= 1, let d = abl[0].mData else { return }
            let n = max(1, Int(abl[0].mNumberChannels))
            stride = n
            if isFloat { let b = d.assumingMemoryBound(to: Float.self); f0 = b; if n > 1 { f1 = b + 1 } }
            else { let b = d.assumingMemoryBound(to: Int16.self); i0 = b; if n > 1 { i1 = b + 1 } }
        } else {
            guard abl.count >= 1, let d0 = abl[0].mData else { return }
            if isFloat { f0 = d0.assumingMemoryBound(to: Float.self) } else { i0 = d0.assumingMemoryBound(to: Int16.self) }
            if abl.count > 1, let d1 = abl[1].mData {
                if isFloat { f1 = d1.assumingMemoryBound(to: Float.self) } else { i1 = d1.assumingMemoryBound(to: Int16.self) }
            }
        }
        let stereo = isFloat ? (f1 != nil) : (i1 != nil)
        let eq = c.eqOn
        for i in 0..<frames {
            let o = i * stride
            var s0: Float = isFloat ? f0![o] : Float(i0![o]) / 32768
            var s1: Float = 0
            if stereo { s1 = isFloat ? f1![o] : Float(i1![o]) / 32768 }
            if eq {
                s0 = filter(s0, 0, c)
                if stereo { s1 = filter(s1, 1, c) }
            }
            s0 *= c.preamp
            if stereo {
                s1 *= c.preamp
                if c.mono { let m = (s0 + s1) * 0.5; s0 = m; s1 = m }
                s0 *= c.left; s1 *= c.right
            }
            s0 = shape(s0, c.limiter)
            if isFloat { f0![o] = s0 } else { i0![o] = Int16(s0 * 32767) }
            if stereo {
                s1 = shape(s1, c.limiter)
                if isFloat { f1![o] = s1 } else { i1![o] = Int16(s1 * 32767) }
            }
        }
        SoundFX.shared.framesSeen += Int64(frames)
    }
}
