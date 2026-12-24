"""배경 캐럴(src/sound/carol.mp3)을 만든다. python art/carol.py 음색.sf2 저장할.mp3

곡은 저작권이 끝난 옛 캐럴 네 곡이고, 오르골과 하프, 현악기로 직접 편곡했다.
음색은 FluidR3 GM(MIT 라이선스)이다. fluidsynth, ffmpeg, mido가 필요하다.
"""

import random
import subprocess
import sys
import tempfile

import mido

TICKS = 480
NOTES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
CHORDS = {
    "C": (0, 4, 7), "D": (2, 6, 9), "Dm": (2, 5, 9), "E": (4, 8, 11), "F": (5, 9, 12), "G": (7, 11, 14), "Am": (9, 12, 16),
}
BOX, CELESTA, HARP, STRINGS, PLUCK, BELLS = 0, 1, 2, 3, 4, 9

# 가락은 '음이름옥타브:박', 마디는 |로 나눈다. 화음은 마디마다 하나나 둘이다.
JINGLE_VERSE = (
    "G4 E5 D5 C5|G4:3 G4:.5 G4:.5|G4 E5 D5 C5|A4:4|A4 F5 E5 D5|B4:4|G5 G5 F5 D5|E5:4|"
    "G4 E5 D5 C5|G4:4|G4 E5 D5 C5|A4:3 A4|A4 F5 E5 D5|G5 G5 G5 G5|A5 G5 F5 D5|C5:2 G5:2",
    "C C C F Dm G G C C C C F Dm G G C",
)
JINGLE = (
    "E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|E5 D5 D5 E5|D5:2 G5:2|"
    "E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|G5 G5 F5 D5|C5:4",
    "C C C C F C D G C C C C F C G C",
)
SILENT = (
    "G4:1.5 A4:.5 G4|E4:3|G4:1.5 A4:.5 G4|E4:3|D5:2 D5|B4:3|C5:2 C5|G4:3|A4:2 A4|C5:1.5 B4:.5 A4|G4:1.5 A4:.5 G4|E4:3|"
    "A4:2 A4|C5:1.5 B4:.5 A4|G4:1.5 A4:.5 G4|E4:3|D5:2 D5|F5:1.5 D5:.5 B4|C5:3|E5:3|C5 G4 E4|G4:1.5 F4:.5 D4|C4:3|C4:3",
    "C C C C G G C C F F C C F F C C G G C C C G C C",
)
DECK_A = "G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5|C5 B4 C5:2"
DECK = (
    f"{DECK_A}|{DECK_A}|D5:1.5 E5:.5 F5 D5|E5:1.5 F5:.5 G5 D5|E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6|B5 A5 G5:2|"
    "G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5|E5 D5 C5:2",
    "C C G,C G,C C C G,C G,C G C,G C,Am D,G C C F,C G,C",
)
WISH = (
    "R:2 G4|C5 C5:.5 D5:.5 C5:.5 B4:.5|A4 A4 A4|D5 D5:.5 E5:.5 D5:.5 C5:.5|B4 G4 G4|E5 E5:.5 F5:.5 E5:.5 D5:.5|"
    "C5 A4 G4:.5 G4:.5|A4 D5 B4|C5:2 G4|C5 C5 C5|B4:2 B4|C5 B4 A4|G4:2 D5|E5 D5 C5|G5 G4 G4:.5 G4:.5|A4 D5 B4|C5:3",
    "C C F D G E Am F,G C C G D G C G F,G C",
)

random.seed(12)
events = {channel: [] for channel in (BOX, CELESTA, HARP, STRINGS, PLUCK, BELLS)}


def play(channel, pitch, start, length, loud):
    at = max(0, start + random.uniform(-0.012, 0.012))  # 사람이 켠 것처럼 조금씩 어긋나게
    loud = max(1, min(127, round(loud + random.uniform(-5, 5))))
    events[channel].append((round(at * TICKS), 1, pitch, loud))
    events[channel].append((round((at + length) * TICKS), 0, pitch, 0))


def pitch_of(name):
    return 12 * (int(name[-1]) + 1) + NOTES[name[0]] + ("#" in name)


def song(tune, start, beats, bells=False, high=0, soft=0):
    melody, chords = tune
    bars = melody.split("|")
    chords = chords.split()
    assert len(bars) == len(chords), (len(bars), len(chords))
    for number, (bar, names) in enumerate(zip(bars, chords)):
        at = start + number * beats
        for word in bar.split():
            name, _, long = word.partition(":")
            long = float(long or 1)
            if name != "R":
                strong = 8 if at % beats == 0 else 0
                play(BOX, pitch_of(name) + 12 + high, at, long + 0.8, 88 + strong - soft)
                play(CELESTA, pitch_of(name), at, long + 0.3, 60 + strong - soft)
            at += long
        begin = start + number * beats
        assert at == begin + beats, (bar, at - begin)
        names = names.split(",")
        for part, name in enumerate(names):
            low = begin + part * beats / len(names)
            wide = beats / len(names)
            root, third, fifth = CHORDS[name]
            play(PLUCK, 36 + root, low, 0.9, 66 - soft)
            for tone in (root, third, fifth):
                play(STRINGS, 48 + tone, low, wide - 0.05, 44 - soft // 2)
            steps = [root, fifth, root + 12, third + 12, fifth + 12, third + 12, root + 12, fifth]
            for i in range(round(wide * 2)):
                play(HARP, 48 + steps[i % 8], low + i / 2, 1.2, 50 - soft)
        if bells:
            for i in range(beats * 2):
                play(BELLS, 83, begin + i / 2, 0.4, 46 if i % 2 == 0 else 30)
    return start + len(bars) * beats


tempos = []


def tempo(at, speed):
    tempos.append((round(at * TICKS), speed))


now = 1
tempo(0, 132)
now = song(JINGLE_VERSE, now, 4, bells=True)
now = song(JINGLE, now, 4, bells=True)
now += 2
tempo(now, 84)
now = song(SILENT, now, 3, soft=8)
now += 2
tempo(now, 126)
now = song(DECK, now, 4, bells=True)
now += 1
tempo(now, 138)
now = song(WISH, now, 3, bells=True)
now = song(JINGLE, now + 1, 4, bells=True)

midi = mido.MidiFile(ticks_per_beat=TICKS)
track = mido.MidiTrack()
midi.tracks.append(track)
last = 0
for at, speed in tempos:
    track.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(speed), time=at - last))
    last = at
SOUNDS = {BOX: (10, 118, 64), CELESTA: (8, 88, 52), HARP: (46, 60, 84), STRINGS: (48, 42, 44), PLUCK: (45, 56, 64), BELLS: (0, 60, 90)}
for channel, notes in events.items():
    track = mido.MidiTrack()
    midi.tracks.append(track)
    sound, volume, pan = SOUNDS[channel]
    track.append(mido.Message("program_change", channel=channel, program=sound))
    for control, value in ((7, volume), (10, pan), (91, 70)):
        track.append(mido.Message("control_change", channel=channel, control=control, value=value))
    last = 0
    for at, on, pitch, loud in sorted(notes):
        track.append(mido.Message("note_on" if on else "note_off", channel=channel, note=pitch, velocity=loud, time=at - last))
        last = at

with tempfile.TemporaryDirectory() as folder:
    midi.save(f"{folder}/carol.mid")
    subprocess.run(
        ["fluidsynth", "-ni", "-g", "0.7", "-r", "44100", "-o", "synth.reverb.room-size=0.75", "-o", "synth.reverb.level=0.8",
         "-F", f"{folder}/carol.wav", sys.argv[1], f"{folder}/carol.mid"],
        check=True, stdout=subprocess.DEVNULL,
    )
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", f"{folder}/carol.wav", "-af", "highpass=f=90,loudnorm=I=-20:TP=-2,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
         "-ar", "44100", "-b:a", "96k", "-map_metadata", "-1", sys.argv[2]],
        check=True,
    )
