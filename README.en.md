# Interview Practice Studio HK 升學面試練習室

Interview scenario practice for Primary 1 (K3 → P1) and Secondary 1 (P6 → S1)
admissions in Hong Kong, in Cantonese, Putonghua and English, practised together with parents.
Take it slowly — original prompts that help children speak with confidence.

**Free, no ads, MIT open source — anyone may use it.** No account, no tracking,
no uploads; records and settings stay on your device.

[繁體中文](README.md) · [简体中文](README.zh-CN.md)

## Important boundaries (please read first)

- All prompts are **original practice questions** — not real questions from any
  school, and not a representation of any school's admission criteria.
- This app **does not guarantee admission** and does not sell anxiety.
  Practice is about helping children feel comfortable speaking.
- No AI, no API key: children's privacy comes first, and on-device practice is enough.

## Features (v1.4.0)

- **One prompt for today (gently)**: a stable pick by date and track as a
  relaxed starting point; swap it if it does not suit. No streak counting,
  no reminders, nothing to catch up — no pressure.
- **Parent one-minute weekly summary**: generated on-device from the last
  7 days (days practised, sessions, mock interviews, most-practised category,
  one gentle next step), with a kind empty-week message. Copy it for family
  with one tap — copy only, never sent automatically; nothing uploaded,
  no ranking, not an ability diagnosis.
- **Two tracks**: 32 prompts each for P1 and S1, 64 original scenarios in total —
  self-introduction, picture storytelling, everyday questions, polite responses,
  sharing interests, situational judgement, group cooperation, listen-and-follow,
  picture sequencing and parent interview practice (10 categories, 3–4 per track).
  Each prompt card shows who answers (child / parent / parent reads, child does /
  answer together).
- **Mock interview flow**: one tap from home runs 6 prompts in order (greeting →
  self-introduction → picture → everyday life → interests → situation) plus a
  farewell card, with progress, rest and skip, and no timer by default. One rating
  sheet at the end, saved as a single mock record.
- **On-device recording playback**: record, stop and listen back during practice.
  Recordings stay on the device only (IndexedDB) — never uploaded, excluded from
  JSON export, deletable at any time, playable/deletable from the records list.
  No microphone, denied permission or an unsupported browser shows a gentle
  fallback message and practice continues as normal.
- **Original SVG scene illustrations**: park, rainy school gate, library, city
  street, classroom, birthday party, market and station platform — low-stimulation,
  distinguished by shape and label rather than colour alone, with trilingual
  accessibility labels and no external images.
- **Cantonese / Putonghua / English practice** with instant switching; read-aloud
  uses the device's built-in voice (quality in all three languages depends on
  device support, labelled honestly). Putonghua prompts are shown in Simplified
  Chinese; 16 prompts have a labelled spoken-Putonghua version and the rest use
  the Simplified written version — we do not pretend all have a spoken version.
  The mock flow supports Putonghua too, and records label the practice language.
- **Gentle next-step suggestion**: based on the weakest average rating dimension
  and the least-practised category, suggesting what to try next (visible on the
  home screen in simple mode, one tap to practise it). Clearly a practice
  suggestion, not an ability diagnosis; no ranking, no anxiety. A starter
  suggestion is shown when there are no records yet.
- **Large-print practice cards**: one large prompt per page, clear in black and
  white for grandparents practising together; choose track/category/language to
  print a set or the current prompt, hints optional, with the original-prompt
  label and rating blanks. The existing rating-sheet print is kept.
- **Multiple child profiles**: siblings keep separate records, ratings, progress
  and suggestions, switched with large home-screen buttons; add/rename (please
  use nicknames, not real names) and delete (records and recordings together,
  double confirmation, at least one profile remains). Old records migrate to
  the default profile without loss; export covers only the current child with
  the nickname in the file name; clearing affects only the current child and
  says so. The on-the-day checklist is shared by the family. Profiles stay
  on-device only.
- **Parent custom prompts**: parents add their own prompts by track/category.
  Traditional Chinese prompt and hint are required; Simplified/English are optional
  (missing versions are labelled and Traditional Chinese is shown instead — never faked).
  Labelled "Parent custom prompt · Not a real school question", editable/deletable,
  included in normal practice, category filters, suggestions and print cards, with
  ratings and records as usual. Mock interviews exclude them by default; ticking the
  option lets the first matching custom prompt replace its category slot (still 6 prompts).
  On-device only (max 100), JSON export/import with format and count validation and no
  code execution; deleting a prompt keeps old records.
- **English listen-and-repeat**: English prompts are read slowly sentence by sentence
  (about 0.7x), pausing after each sentence for your child to repeat (3/5/8 seconds or
  tap Next yourself), with sentence progress and replay/stop. No recording, no scoring,
  no pretend pronunciation marks; voice depends on the device. Custom prompts without
  an English version are labelled honestly.
- **Thinking hint cards**: direction, not model answers — no memorising.
- **Parent rating sheet**: politeness, clarity, focus, expression, confidence on a
  gentle three-level scale. No ranking, no deductions. Records stay on-device;
  export JSON (per profile), print, or clear (per profile) any time.
- **Parent guide**: mindset, how to practise together, interview manners,
  SEN / shy-child support, and an on-the-day checklist.
- **Simple / advanced modes**: large text and buttons with few steps, or category
  filters, optional no-pressure timer, and statistics.
- **Three languages**: Traditional Chinese (Hong Kong wording, default),
  Simplified Chinese, English — instant switching, remembered; interface and
  prompts fully translated.
- **Accessibility**: three text sizes, high contrast, reduced motion, keyboard
  navigation (←/→), screen-reader labels, low-stimulation colours.
- **PWA**: first opening needs a network; offline afterwards. Gentle update prompt
  (same-origin version check at most once a day; snooze 7 days or skip; silent offline).

## Name (preliminary check, not legal clearance)

1. **升學面試練習室 Interview Practice Studio HK** (recommended)
2. 自信開口練習室 Speak-Up Studio HK
3. 升學表達小教室 Expression Classroom HK

A preliminary public-search check on 2026-12-21 (Chinese name, English name,
interview-practice-hk related domains, IG/Threads handles) found no product with the
same name; see [docs/名稱查核.md](docs/名稱查核.md). This is **not legal clearance**
and does not guarantee domain or handle availability; a formal Hong Kong IPD trade
mark search and on-platform checks are needed before formal promotion.
Real-device acceptance items are listed in [docs/真機驗收清單.md](docs/真機驗收清單.md),
with unverified items stated honestly.

## Platform

GitHub only (public repository + GitHub Pages): free, transparent, no account needed.

## Tests

```bash
node tests/run-tests.js
python3 scripts/check.py
```

See the product comparison in [docs/產品比較.md](docs/產品比較.md).

## Licence

MIT License. Schools, parent groups and community organisations are welcome to
use and adapt it; please keep the "original prompts, not real school questions,
no admission guarantee" notices when adapting.
