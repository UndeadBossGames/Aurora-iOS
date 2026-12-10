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

    func set(on: Bool, gains: [Float], preampDb: Float, mono: Bool, balance: Float, limiter: Bool) {
        counter += 1
        var g = gains
        while g.count < 10 { g.append(0) }
        config = SoundConfig(on: on, gains: Array(g.prefix(10)), preampDb: preampDb, mono: mono, balance: max(-1, min(1, balance)), limiter: limiter, version: counter)
    }

    /// Put the tap on a song before it plays.
    func attach(_ item: AVPlayerItem) {
        guard let track = item.asset.tracks(withMediaType: .audio).first else { return }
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
        guard MTAudioProcessingTapCreate(kCFAllocatorDefault, &cb, kMTAudioProcessingTapCreationFlag_PostEffects, &tap) == noErr, let t = tap else { return }
        let params = AVMutableAudioMixInputParameters(track: track)
        params.audioTapProcessor = t.takeRetainedValue()
        let mix = AVMutableAudioMix()
        mix.inputParameters = [params]
        item.audioMix = mix
    }
}

private final class TapState {
    var rate: Float = 44100
    var channels = 2
    var interleaved = false
    var usable = false
    var seen = -1
    // per channel, per band: 5 coefficients (b0 b1 b2 a1 a2) and 2 state values
    var coef = [Float](repeating: 0, count: 10 * 5)
    var z = [Float](repeating: 0, count: 2 * 10 * 2)

    func prepare(_ f: AudioStreamBasicDescription) {
        rate = Float(f.mSampleRate)
        channels = max(1, min(2, Int(f.mChannelsPerFrame)))
        interleaved = (f.mFormatFlags & kAudioFormatFlagIsNonInterleaved) == 0
        usable = f.mFormatID == kAudioFormatLinearPCM && (f.mFormatFlags & kAudioFormatFlagIsFloat) != 0 && f.mBitsPerChannel == 32
        z = [Float](repeating: 0, count: 2 * 10 * 2)
        seen = -1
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

    func process(_ list: UnsafeMutablePointer<AudioBufferList>, _ frames: Int) {
        let c = SoundFX.shared.config
        guard usable, c.active, frames > 0 else { return }
        if seen != c.version { recalc(c); seen = c.version }
        let abl = UnsafeMutableAudioBufferListPointer(list)
        var ptrs: [UnsafeMutablePointer<Float>] = []
        var stride = 1
        if interleaved {
            guard abl.count >= 1, let d = abl[0].mData else { return }
            let n = Int(abl[0].mNumberChannels)
            stride = max(1, n)
            let base = d.assumingMemoryBound(to: Float.self)
            for ch in 0..<min(2, n) { ptrs.append(base + ch) }
        } else {
            for ch in 0..<min(2, abl.count) { if let d = abl[ch].mData { ptrs.append(d.assumingMemoryBound(to: Float.self)) } }
        }
        guard !ptrs.isEmpty else { return }
        let nch = ptrs.count
        let eq = c.eqOn
        for i in 0..<frames {
            var s0: Float = 0, s1: Float = 0
            for ch in 0..<nch {
                var x = ptrs[ch][i * stride]
                if eq {
                    for b in 0..<10 where abs(c.gains[b]) > 0.05 {
                        let o = b * 5, zi = (ch * 10 + b) * 2
                        let y = coef[o] * x + z[zi]
                        z[zi] = coef[o + 1] * x - coef[o + 3] * y + z[zi + 1]
                        z[zi + 1] = coef[o + 2] * x - coef[o + 4] * y
                        x = y
                    }
                }
                if ch == 0 { s0 = x * c.preamp } else { s1 = x * c.preamp }
            }
            if nch == 2 {
                if c.mono { let m = (s0 + s1) * 0.5; s0 = m; s1 = m }
                s0 *= c.left; s1 *= c.right
            }
            for ch in 0..<nch {
                var y = ch == 0 ? s0 : s1
                if c.limiter {
                    let a = abs(y)
                    if a > 0.8 { y = (y < 0 ? -1 : 1) * (0.8 + 0.2 * tanhf((a - 0.8) / 0.2)) }
                } else if y > 1 { y = 1 } else if y < -1 { y = -1 }
                ptrs[ch][i * stride] = y
            }
        }
    }
}
