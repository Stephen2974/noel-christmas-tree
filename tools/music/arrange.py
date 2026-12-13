# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pyloudnorm", "imageio-ffmpeg"]
# ///
"""Render the jukebox locally with `uv run tools/music/arrange.py`.

All voicings, performances and instruments are generated here. The first four
arrangements use traditional carol melodies. Noël Waltz is an original piece.
"""
import argparse
from pathlib import Path

from engine import Piece, midi


# Each voicing starts on a bass note. Higher notes are the inner parts.
CHORDS = {
    "C": "C3 G3 C4 E4 G4", "C/E": "E3 G3 C4 E4 G4", "C/G": "G2 G3 C4 E4 G4",
    "C6": "C3 G3 A3 E4 G4", "C7": "C3 G3 Bb3 E4 G4", "Cm": "C3 G3 Bb3 Eb4 G4",
    "D7": "D3 A3 C4 F#4 A4", "Dm": "D3 A3 D4 F4 A4", "Dm7": "D3 A3 C4 F4 A4",
    "Em": "E3 B3 D4 G4 B4", "E7": "E3 B3 D4 G#4 B4",
    "F": "F2 C3 A3 C4 F4", "F/A": "A2 F3 A3 C4 F4", "FM": "F2 C3 A3 E4 G4",
    "Fm7": "F2 C3 Ab3 Eb4 F4",
    "G": "G2 D3 B3 D4 G4", "G7": "G2 D3 B3 F4 G4", "Gm7": "G2 D3 Bb3 F4 G4",
    "Am": "A2 E3 A3 C4 E4", "Am7": "A2 E3 G3 C4 E4",
    "Bb": "Bb2 F3 Bb3 D4 F4", "Bb7": "Bb2 F3 Ab3 D4 F4", "Bb/D": "D3 F3 Bb3 D4 F4",
    "Eb": "Eb3 Bb3 Eb4 G4 Bb4", "Eb/G": "G2 Eb3 G3 Bb3 Eb4",
    "Ab": "Ab2 Eb3 Ab3 C4 Eb4", "AbM": "Ab2 Eb3 G3 C4 Eb4", "Abm": "Ab2 Eb3 Ab3 Cb4 Eb4",
}


def accompaniment(piece, start, chords, feel, gain=1, strings=0, transpose=0):
    """Play a little differently on each bar, with legato or offbeat left hand."""
    for i, chord in enumerate(chords.split()):
        b = start + i * piece.bar
        p = [midi(n) + transpose for n in CHORDS[chord].split()]
        if feel == "roll":
            shape = ("012321", "013423", "012431", "01231-")[i % 4]
            for j, index in enumerate(shape):
                if index != "-":
                    piece.play(b + j/2, p[int(index)], 3 - j/2, gain * [.47,.34,.31,.26,.29,.24][j])
        elif feel == "sway":
            piece.play(b, p[0], 2.92, .51 * gain)
            piece.play(b + .5, p[1], 2.5, .31 * gain)
            piece.play(b + 1, p[2], 1.8, .29 * gain)
            piece.play(b + 1.04, p[3], 1.7, .21 * gain)
            if i % 4 != 3:
                piece.play(b + 2, p[4 if i % 2 else 1], .86, .22 * gain)
        elif feel == "dance":
            piece.play(b, p[0], 1.45, .54 * gain, "bass")
            piece.play(b, p[1], 1.25, .28 * gain)
            for j in (1, 2):
                piece.play(b + j, p[2], .41, .35 * gain)
                piece.play(b + j + .02, p[3], .36, .32 * gain)
            if i % 2 == 0:
                piece.play(b + 2.5, p[4], .33, .25 * gain)
        elif feel == "swing":
            for j in (0, 2):
                piece.play(b + j, p[j//2], 1.28, .53 * gain, "bass")
                piece.play(b + j + .67, p[1], .2, .25 * gain)
                for k in (2, 3, 4):
                    piece.play(b + j + 1 + (k-2)*.016, p[k], .41, .24 * gain)
                piece.play(b + j + 1.67, p[3], .25, .17 * gain)
            for j in range(4):
                piece.play(b + j, 60 + j, .52, (.056 if j%2 else .039) * gain, "jingle", -.43)
        if strings:
            for j, pos in [(1,-.45), (2,.42), (3,-.08)]:
                piece.play(b - .06, p[j], piece.bar * .96, strings * gain * .11, "strings", pos)


def phrase(piece, b, score, bars, piano, box, transpose=0):
    balance = {
        "silent-night": (.55, 1.98), "o-christmas-tree": (.78, 1.52),
        "we-wish-you": (.62, 1.55), "jingle-bells": (.48, 1.42),
        "noel-waltz": (.67, 1.34),
    }
    piano_gain, box_gain = balance[piece.name]
    end = piece.line(b, score, piano * piano_gain, "piano", transpose, 1.19, -.09)
    assert end == b + bars * piece.bar, (score, end - b)
    if box:
        piece.line(b + .015, score, box * box_gain, "box", transpose + 12, .96, .02)


def sparkle(piece, beat, notes, step=.25, strength=.23, transpose=0):
    for i, note in enumerate(notes.split()):
        piece.play(beat + step * i, midi(note) + transpose, 1.8,
                   strength * (.97 ** i), "box", -.49 + .13 * i)


def silent_night():
    p = Piece("silent-night", "Silent Night", 67, 3, 2521, .244, 3.8)
    p.rubato = {5:1.08, 11:1.2, 22:1.1, 23:1.22, 34:1.06, 35:1.13,
                47:1.19, 53:1.08, 59:1.26, 64:1.14, 65:1.24, 71:1.16, 74:1.2}
    a = "G4:1.5 A4:.5 G4 E4:3"
    b = "A4:2 A4 C5:1.5 B4:.5 A4 " + a
    phrase(p, 0, a, 2, .83, .54)
    phrase(p, 6, a, 2, .74, .47)
    phrase(p, 12, "D5:2 D5 B4:3 C5:2 C5 G4:3", 4, .9, .44)
    phrase(p, 24, b, 4, .87, .35)
    phrase(p, 36, b, 4, .76, .56)
    phrase(p, 48, "D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3", 4, 1, .43)
    phrase(p, 60, "C5:1.5 G4:.5 E4 G4:1.5 F4:.5 D4 C4:6", 4, .76, .47)
    accompaniment(p, 0, "C C/E C6 Am7", "sway", .94)
    accompaniment(p, 12, "G G7 C C7", "roll", .89, .68)
    accompaniment(p, 24, "F FM C/E Am7 F F/A C/G C/E", "roll", .92, .84)
    accompaniment(p, 48, "Dm7 G7 C Am7", "roll", 1.04, 1.18)
    accompaniment(p, 60, "C/G G7 C FM", "sway", .86, .82)
    sparkle(p, 4.5, "G5 C6 E6", .45, .15)
    sparkle(p, 10.5, "E6 C6 G5", .5, .18)
    sparkle(p, 22.5, "E5 G5 C6 E6", .33, .24)
    sparkle(p, 34, "C5 E5 A5 C6 G6", .39, .21)
    sparkle(p, 46.5, "G5 E5 C5", .5)
    sparkle(p, 56, "E5 G5 C6", .32, .21)
    sparkle(p, 58.5, "A5 G5 E5", .5, .28)
    sparkle(p, 67.5, "G4 C5 E5 G5 A5 C6 E6 G6", .45, .25)
    p.line(72, "C3:.5 G3:.5 E4:.5 G4:.5 C5:.5 D5:.5 E5:3", .31, hold=2.6)
    p.play(72, "C4", 4, .11, "strings")
    p.play(75, "C6", 2.45, .19, "box", -.13)
    return p


def christmas_tree():
    p = Piece("o-christmas-tree", "O Christmas Tree", 76, 3, 347, .25, 3.3)
    p.rubato = {5:1.12, 28:1.08, 29:1.18, 41:1.09, 51:1.12, 52:1.23,
                76:1.08, 77:1.12, 97:1.12, 98:1.22, 99:1.3}
    a = "F4 F4 F4:.5 G4:.5 A4 A4 A4:.5 A4:.5 G4:.5 A4:.5 Bb4 E4:.5 G4:.5 F4:2 "
    b = "A4 D5 C5:.5 C5:.5 Bb4 Bb4 Bb4:.5 Bb4:.5 G4 C5 Bb4:.5 Bb4:.5 A4:2 C4"
    p.line(0, "F3:.5 C4:.5 F4:.5 A4:.5 C5 F5:2 C4", .55, hold=2.1)
    sparkle(p, .5, "A5 C6 F6 C6 A5", .51, .25)
    p.play(5, "C5", 1, .43, "box")
    for i, shift in enumerate([0, 2]):
        begin = 6 + 48 * i
        phrase(p, begin, a + "C4", 4, .91, .14 if not i else .55, shift)
        phrase(p, begin + 12, a + "C5:.5 C5:.5", 4, .85, .4, shift)
        phrase(p, begin + 24, b, 4, .8, .47, shift)
        phrase(p, begin + 36, a + ("D4" if not i else "-"), 4, .91, .42, shift)
        accompaniment(p, begin, "F Dm C7 F", "roll" if i else "sway", .91, i*.86, shift)
        accompaniment(p, begin+12, "F/A Dm7 C7 F", "roll", .89, .64, shift)
        accompaniment(p, begin+24, "F/A Bb Gm7 F/A", "sway", .94, .9, shift)
        accompaniment(p, begin+36, "F Bb C7 F", "roll", .92, .7, shift)
        sparkle(p, begin + 9, "A5 C6 F6 C6", .42, .19, shift)
        sparkle(p, begin + 32, "D6 C6 Bb5", .29, .15, shift)
    sparkle(p, 100, "D5 G5 B5 D6 G6", .55, .28)
    p.line(102, "G2:.5 D3:.5 B3:.5 D4:.5 G4:3", .36, hold=2)
    return p


def we_wish_you():
    p = Piece("we-wish-you", "We Wish You a Merry Christmas", 92, 3, 483, .218, 2.8)
    a = ("C5 C5:.5 D5:.5 C5:.5 B4:.5 A4 A4 A4 "
         "D5 D5:.5 E5:.5 D5:.5 C5:.5 B4 G4 G4 "
         "E5 E5:.5 F5:.5 E5:.5 D5:.5 C5 A4 G4:.5 G4:.5 A4 D5 B4 C5:2 ")
    b = ("C5 C5 C5 B4:2 B4 C5 B4 A4 G4:2 G4 "
         "E5 D5 C5:.5 C5:.5 G4 A4 G4:.5 G4:.5 A4 D5 B4 C5:2 ")
    p.line(0, "C4:.5 E4:.5 G4 C5:.5 E5:.5 G5:2 G4", .57, hold=1.75)
    sparkle(p, 2, "C6 E6 G6", .5, .34)
    for i in range(2):
        begin = 6 + 48*i
        phrase(p, begin, a+"G4", 8, .9, .47 if i else .26)
        phrase(p, begin+24, b+("G4" if i == 0 else "-"), 8, .84, .51)
        accompaniment(p, begin, "C F D7 G E7 Am Dm7 C", "dance", 1, .44 if i else 0)
        accompaniment(p, begin+24, "Am7 Em F G C/E F Dm C", "roll" if not i else "dance", .86, .7)
        for offset in [19.5, 43.5]:
            p.play(begin + offset, "G2", 1.5, .43, "bass")
            p.play(begin + offset, "F4", 1.18, .28)
        p.rubato[begin+20] = 1.1
        p.rubato[begin+44] = 1.14 + .28*i
        sparkle(p, begin + 9.5, "G5 B5 D6", .5, .21)
        sparkle(p, begin + 33.5, "G5 D6 B5", .5, .23)
        sparkle(p, begin + 45.5, "E5 G5 C6", .45, .22)
    p.line(102, "C3:.5 G3:.5 E4:.5 G4:.5 C5:2", .5, hold=2)
    p.play(104, "C6", 2, .3, "box")
    return p


def jingle_bells():
    p = Piece("jingle-bells", "Jingle Bells", 116, 4, 86, .173, 2.35)
    refrain = ("E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 "
               "F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 ")
    opening = refrain + "G4 G4 F4 D4 C4:4"
    chorus = refrain + "D4 D4 E4 D4:3 G4:2 " + opening
    verse = ("G3 E4 D4 C4 G3:4 G3:.5 G3:.5 E4 D4 C4 A3:4 "
             "A3 F4 E4 D4 B3:4 G4 G4 F4 D4 E4:4 "
             "G3 E4 D4 C4 G3:4 G3:.5 G3:.5 E4 D4 C4 A3:4 "
             "A3 F4 E4 D4 G4 G4 G4 G4 A4 G4 F4 D4 C4:2 G3:2")
    # An opening half-chorus, a verse and the final refrain.
    phrase(p, 0, opening, 8, .8, .66)
    phrase(p, 32, verse, 16, .77, .42)
    phrase(p, 96, chorus, 16, .88, .58)
    accompaniment(p, 0, "C C C C7 F C/G G7 C", "swing", .93)
    accompaniment(p, 32, "C C C F F G7 G7 C C C C F Dm G G7 C", "swing", .83)
    accompaniment(p, 96, "C C C C7 F C/G G G7 C C C C7 F C/G G7 C", "swing", .98, .43)
    for t in [13, 29, 45, 53, 61, 77, 109, 141, 157]:
        sparkle(p, t, "E5 G5 C6" if t not in [45, 77] else "F5 A5 C6", .55, .24)
    p.rubato = {30:1.06, 31:1.1, 152:1.1, 153:1.11, 154:1.17, 155:1.31}
    p.play(160, "C3", 1.5, .43, "bass")
    p.play(160, "E4", 1.2, .38)
    p.play(160, "G4", 1.4, .41)
    p.play(160, "C5", 1.5, .43)
    p.play(160, "C6", 2, .41, "box")
    return p


def noel_waltz():
    p = Piece("noel-waltz", "Noël Waltz", 73, 3, 1225, .269, 4.1)
    a = ("G4 Bb4 Eb5 D5:1.5 Bb4:.5 F4 G4:.5 Bb4:.5 G5 F5 Eb5:2 Bb4 "
         "C5:.5 Eb5:.5 G5 Bb5 Ab5:1.5 G5:.5 Eb5 F5:1.5 D5:.5 Bb4 Eb5:3")
    b = ("Bb4 G5 Eb5 D5:.5 F5:.5 Bb5 Ab5 G5:1.5 Eb5:.5 Bb4 C5:2 G4 "
         "Ab4 C5 Eb5 G5 F5:.5 D5:.5 Bb4 Eb5:3 -:3")
    c = ("C5:.5 Eb5:.5 G5 Eb5 F5:.5 Ab5:.5 C6 Bb5 G5 F5 D5 Eb5:2 Bb4 "
         "C5 Eb5 G5 Ab5:.5 G5:.5 F5 Eb5 D5:2 F5 Bb5:3")
    phrase(p, 0, a, 8, .82, .15)
    phrase(p, 24, b, 8, .8, .34)
    phrase(p, 48, c, 8, .85, .38)
    phrase(p, 72, a, 8, .7, .44)
    accompaniment(p, 0, "Eb Bb/D Cm Eb/G Ab Abm Bb7 Eb", "roll", .91, .54)
    accompaniment(p, 24, "Eb/G Bb7 Cm AbM Fm7 Bb7 Eb Eb", "sway", .9, .77)
    accompaniment(p, 48, "Cm Fm7 Bb7 Eb/G Ab Fm7 Bb Bb7", "roll", .94, 1.09)
    accompaniment(p, 72, "Eb Bb/D Cm Eb/G Ab Abm Bb7 Eb", "roll", .82, .7)
    sparkle(p, 10.5, "G5 Eb5 Bb4", .5, .24)
    sparkle(p, 22, "G5 Bb5 Eb6", .42, .19)
    sparkle(p, 44, "Eb5 G5 Bb5 F6 Eb6 Bb5 G5", .5, .27)
    sparkle(p, 70, "F5 Ab5 D6 F6", .5, .17)
    p.line(96, "G4 Bb4 Eb5 G5:3", .42, hold=2.1)
    accompaniment(p, 96, "AbM Eb", "sway", .73, .55)
    sparkle(p, 99.5, "Eb5 G5 Bb5 Eb6", .47, .19)
    p.rubato = {11:1.09, 22:1.13, 23:1.2, 45:1.09, 46:1.09, 47:1.24, 69:1.09,
                70:1.14, 71:1.25, 91:1.12, 92:1.29, 97:1.13, 98:1.25, 99:1.36}
    return p


if __name__ == "__main__":
    pieces = [silent_night(), christmas_tree(), we_wish_you(), jingle_bells(), noel_waltz()]
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[2] / "public/music")
    args.add_argument("--only", choices=[p.name for p in pieces], help="Render one track")
    cli = args.parse_args()
    cli.out.mkdir(parents=True, exist_ok=True)
    for piece in pieces:
        if not cli.only or cli.only == piece.name:
            piece.render(cli.out)
