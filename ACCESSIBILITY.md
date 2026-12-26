# Accessibility

What Flame Music does so that everyone can play it, and what it doesn't do yet. If something stops you from playing,
please [open an issue](../../issues/new/choose) and say what you use (a keyboard, a screen reader, a phone ...):
we'd like to fix it.

## From Edugame Kit

- **Light, dark, and automatic themes**, and **text size** (Normal, Larger, and Largest), in Options (⚙).
- **High contrast** on the header and panels: text 4.5:1 against its background, and 3:1 for the edges of things to
  press, in both themes.
- **How to play** (?, or the `?` key), with the game's keys.
- **Screen reader names** for the header's buttons, in the player's language, and panels that keep the keyboard
  inside while they're open (Escape closes them).
- **The player's language**, chosen in Options.

## What Flame Music does

- **Keyboard:** the computer keyboard plays the piano, the answer buttons work with the arrow keys and Enter, and the keys are in How to play.
- **Screen readers:** each question is read out (`EduGame.prompt`) and describes the answer buttons and the piano; right and wrong answers are read out too (`EduGame.say`). The piano is a labelled application area, so its keys reach it.
- **Colour isn't alone:** a lit piano key gets a mark as well as a colour, the note to play next has an arrow over it, and right and wrong have ✓ and ✗. The green, the red-orange, and the gold were compared as people with each kind of colour-blindness see them.
- **Reading:** the words are in Atkinson Hyperlegible Next, made for readers with low vision (letters such as I, l, and 1 are easy to tell apart).
- **The phoenix and the row of notes and rests** (how far you are) are pictures of what the words beside them say, so screen readers skip them.
- **Text size:** text is sized in `rem`.
- **Motion:** nothing moves by itself, apart from the music and the phoenix's face, which changes without moving.
- **Touch:** the on-screen piano can be played with a finger.

## Known gaps

- **Time:** rhythm lessons and the Playing lessons' checks are played in time with the beat, which is what they teach. Reading lessons are untimed.
- **Music is read from a picture:** the staff is drawn, so a screen reader can't read the notes on it; questions are asked in words where they can be.

Edugame Kit's [docs/ACCESSIBILITY.md](https://github.com/togetherings-org/edugame-kit/blob/main/docs/ACCESSIBILITY.md)
explains each of these and how to check them.
