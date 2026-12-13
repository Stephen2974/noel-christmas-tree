"""Small, deterministic stereo instrument and mixing engine. No sampled instruments."""
from functools import lru_cache
import math
import subprocess

import imageio_ffmpeg
import numpy as np
import pyloudnorm
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d


RATE = 44100
TAU = 2 * math.pi


def midi(note):
    if isinstance(note, int):
        return note
    step = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[note[0]]
    return 12 * (int(note[-1]) + 1) + step + note.count("#") - note.count("b")


def times(duration):
    return np.arange(round(RATE * duration), dtype="f") / RATE


def filter_audio(x, hz, kind="lowpass", order=2):
    filt = signal.butter(order, hz, fs=RATE, btype=kind, output="sos")
    return signal.sosfilt(filt, x, axis=0).astype("f")


def attack(t, seconds):
    return 1 - np.exp(-t / seconds)


@lru_cache(maxsize=200)
def tone(instrument, pitch):
    """A struck string, a plucked tine, a bowed ensemble or a pizzicato bass."""
    rng = np.random.default_rng(pitch + 812)
    f = 440 * 2 ** ((pitch - 69) / 12)
    t = times(8 if instrument == "strings" else 6)
    phase = TAU * f * t
    out = np.zeros_like(t)
    if instrument == "piano":
        # Paired, slightly stretched unison strings beat against the soundboard.
        stiffness = .00012 + .00025 * (f / 580) ** 2
        decay = 1.64 * (260 / f) ** 0.43
        detune = phase * rng.uniform(.00056, .00113)
        drift = .76 * np.exp(-t * 39)
        for n, level in enumerate((1, .46, .28, .18, .1, .062, .02, .031, .028, .021,
                                   .022, .01, .006, .004, .003, .004), 1):
            if n * f > 13000:
                break
            harmonic = n * math.sqrt(1 + stiffness * (n*n - 1))
            phase_offset = rng.uniform(-2.55, 2.55)
            partial = np.sin((phase - drift) * harmonic + phase_offset)
            strike = np.exp(-t * ((3.2 + n * 1.29) / decay))
            sustain = np.exp(-t * ((.67 + n * .28) / decay))
            beating = .53 + .47 * np.cos(detune * n + rng.uniform(-1.02,1.02))
            gain = level * min(1.5, (1450 / (n * f)) ** .79) * rng.uniform(.82, 1.14)
            body = gain * partial * (.5 * strike + .5 * sustain * beating)
            out += body * attack(t, .005 / math.sqrt(n))
            if n <= 4:
                # A late, slightly detuned string lends depth as the hammer recedes.
                string = np.sin(phase * harmonic * 1.0025 + phase_offset + 1.23)
                out += .195 * gain * string * attack(t, .094) * sustain
        hammer = filter_audio(rng.standard_normal(len(t), dtype="f"), 3100)
        thump = filter_audio(rng.standard_normal(len(t), dtype="f"), 650)
        out += .52 * hammer * np.exp(-t * 79)
        out += 1.18 * thump * np.exp(-t * 38)
        out += .32 * np.sin(TAU * 142 * t) * np.exp(-t * 44)
        out *= attack(t, .0015) * min(1.54, (360 / f) ** .35)
    elif instrument == "box":
        # Music-box tooth and the short metallic sound of its release.
        for ratio, gain, length in [(1, .92, .91), (2.003, .31, .54), (2.77, .3, .22),
                                    (5.402, .175, .128), (8.94, .062, .059), (13.3, .039, .03)]:
            if ratio * f > 14500:
                break
            decay = length * (800 / f) ** .62
            out += gain * np.sin(phase * ratio) * np.exp(-t / decay)
        tooth = filter_audio(rng.standard_normal(len(t), dtype="f"), (1040, 7400), "bandpass")
        out += tooth * .68 * np.exp(-t * 184)
        out += .18 * np.sin(phase * 2.001) * np.exp(-t * 13)
        out += .05 * np.sin(phase * 3.98) * np.exp(-t * 7)
        out += .27 * np.sin(t * TAU * (380 + pitch)) * np.exp(-t * 90)
        out *= attack(t, .00115) * min(1.22, (770 / f) ** .48)
    elif instrument == "strings":
        for cents in (-9, -4, 0, 4, 9):
            wobble = np.sin(TAU * rng.uniform(4.2, 5.1) * t + rng.uniform(0, TAU))
            p = phase * 2 ** (cents / 1200) + .17*wobble + rng.uniform(0, TAU)
            out += np.sin(p) + .31 * np.sin(2*p) + .17 * np.sin(3*p) + .1 * np.sin(4*p)
        out *= .42 * attack(t, .45)**2 * (.9 + .1 * np.sin(2*t + pitch))
    elif instrument == "bass":
        p = phase - .43 * np.exp(-55*t)
        out = (np.sin(p) + np.sin(p*2)*.48 + np.sin(p*3)*.21) * np.exp(-t * 3.6)
        out += .18 * np.sin(p * 5.01) * np.exp(-t * 11)
        out *= attack(t, .005) * 1.95
    elif instrument == "jingle":
        for hz in rng.uniform(4000, 13400, 28):
            out += .12 * np.sin(TAU * t * hz) * np.exp(-t * rng.uniform(8, 40))
        out += .4 * filter_audio(rng.standard_normal(len(t), dtype="f"), 5000, "highpass") * np.exp(-t*26)
        out *= attack(t, .006)
    else:
        raise ValueError(instrument)
    return out.astype("f")


def hall(mix, wet, rt):
    """Separate early reflections and a dark, diffuse late field."""
    rng = np.random.default_rng(1225)
    t = times(rt * 1.2)
    for ch in range(2):
        noise = rng.standard_normal(len(t), dtype="f")
        ir = filter_audio(noise, (160, 5500), "bandpass")
        ir *= attack(t, .06) * np.exp(-t * 6.91 / rt)
        ir[t < .029] = 0
        ir *= wet * 1.6 / np.linalg.norm(ir)
        for ms, gain in [(28, .113), (46, .079), (77, .057), (111, .045)]:
            ir[round((ms + rng.uniform(-4, 4)) * .001 * RATE)] += gain
        tail = signal.oaconvolve(mix[:, ch], ir)
        mix[:, ch] += tail[:len(mix)]


def master(mix):
    mix = filter_audio(mix, 33, "highpass")
    mix = filter_audio(mix, 12700)
    meter = pyloudnorm.Meter(RATE)
    mix *= 10 ** ((-17.5 - meter.integrated_loudness(mix)) / 20)
    # A linked lookahead limiter keeps transient peaks below MP3 headroom.
    peak = maximum_filter1d(np.max(np.abs(mix), axis=1), int(.13 * RATE))
    attenuation = uniform_filter1d(np.maximum(1, peak / .81), int(.085 * RATE))
    mix /= attenuation[:, None]
    # Long pedal marks can otherwise leave several seconds of silence at the end.
    window = RATE // 10
    chunks = mix[:len(mix)//window*window].reshape(-1, window, 2)
    active = np.flatnonzero(np.mean(chunks**2, axis=(1, 2)) > 10**-5.3)
    trim = min(len(mix), int((active[-1] + 10) * window))
    mix[trim-RATE:trim] *= np.linspace(1, 0, RATE)[:, None]
    return mix[:trim]


class Piece:
    def __init__(self, name, title, bpm, bar, seed, wet=.24, rt=3.5):
        self.name, self.title, self.bpm, self.bar = name, title, bpm, bar
        self.rng = np.random.default_rng(seed)
        self.wet, self.rt = wet, rt
        self.events = []
        self.rubato = {}

    def play(self, beat, note, length, velocity, voice="piano", pan=0):
        self.events.append((beat, midi(note), length, velocity, voice, pan))

    def line(self, start, notes, velocity, voice="piano", transpose=0, hold=1.0, pan=0):
        # Note durations are in quarter notes. A dash marks a rest.
        beat = start
        for token in notes.split():
            note, _, value = token.partition(":")
            d = float(value or "1")
            if note != "-":
                accent = [1.06, .92, .96, .93][int(beat % self.bar)] if beat % 1 == 0 else .83
                self.play(beat, midi(note) + transpose, d * hold, velocity * accent, voice, pan)
            beat += d
        return beat

    def render(self, destination):
        beats = np.arange(math.ceil(max(e[0] + e[2] for e in self.events)) + 2)
        pace = 1 + .023 * np.cos(beats * .46) + .017 * np.sin(beats * 1.37)
        for beat, multiplier in self.rubato.items():
            pace[beat] *= multiplier
        instants = np.r_[.085, .085 + np.cumsum(pace * 60 / self.bpm)]
        mix = np.zeros((round((instants[-2] + self.rt) * RATE), 2), dtype="f")
        for beat, pitch, length, velocity, voice, pan in sorted(self.events):
            start, end = np.interp([beat, beat + length], np.arange(len(instants)), instants)
            n = max(0, round((start + self.rng.normal(0, .008)) * RATE))
            release = {"strings": .47, "box": .48, "piano": .145}.get(voice, .09)
            sound = tone(voice, pitch)
            count = min(len(mix) - n, len(sound), round((end - start + release * 6) * RATE))
            v = velocity * self.rng.uniform(.92, 1.08)
            wave = sound[:count] * v
            after = round((end - start) * RATE)
            if count > after:
                wave[after:] *= np.exp(-np.arange(count - after, dtype="f") / (RATE * release))
            wave[-100:] *= np.linspace(1, 0, min(100, count))
            pos = np.clip(pan + (pitch - 64) * .009 + self.rng.uniform(-.09, .09), -.76, .76)
            angle = (pos + 1) * math.pi / 4
            mix[n:n+count, 0] += wave * math.cos(angle)
            mix[n:n+count, 1] += wave * math.sin(angle)
        hall(mix, self.wet, self.rt)
        mix = master(mix)
        target = destination / (self.name + ".mp3")
        args = [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y",
                "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
                "-codec:a", "libmp3lame", "-q:a", "3", "-metadata", "title=" + self.title,
                "-metadata", "album=Noël", str(target)]
        subprocess.run(args, input=mix.tobytes(), check=True)
        print(f"{self.title} — {len(mix) / RATE:.2f}s, {len(self.events)} notes, "
              f"{target.stat().st_size / 1000:.0f} KB", flush=True)
