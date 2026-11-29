# IELTS Reading redesign

[Open the local preview](http://127.0.0.1:18765/reading/day-1/)

The workshop keeps the 11 topics in four sections and the 49 activity clusters in their existing sequence. The student-facing title is IELTS Reading. The topic picker groups topics by section, and Previous topic and Next topic still follow the teaching sequence.

The Writing Task 2 reference informed the paper palette, teal controls, serif topic titles and light rules. Activity names and timing share a compact heading. The workspace uses more of the viewport, gives typed answers and “Not sure yet” a shared row, and keeps the passage-only text-size controls. The topic heading has a direct link to the workspace. Passage and questions scroll independently side by side from 1024 px, with single-pane switching on smaller screens.

## Recommended times

All times are approximate minutes. **G** means guided learning or review. **E** means exam-style practice. The figures use the official Academic Reading format of 60 minutes for 40 questions across 2,150–2,750 words as a pacing reference. Exam-style estimates weigh item count and the work of locating, comparing or verifying answers. Guided estimates allow time to try an approach, unpack language, reveal support and compare reasoning. The first read or scan is budgeted once, with later activities allowing targeted rereading. Optional help is included where it accompanies an activity. [IELTS Academic Reading test format](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-reading/)

| Topic | Passage words (approx.) | Activities in order (minutes) | Topic total |
| --- | ---: | --- | ---: |
| Flexible Working | 54 | Seeing what the text is doing **1 G** · Notice the movement **2 G** · Choose a heading **3 E** | **6** |
| Urban Trees | 65 | Notice the building pattern and optional vocabulary **5 G** · Choose a heading **3 E** | **8** |
| Large Language Model | 71 | Notice the order **2 G** · Match terms to meanings **4 G** · Choose a heading **3 E** | **9** |
| Curitiba | 150 | Signals and their jobs and optional vocabulary **6 G** · Choose the headings **5 E** · True detail ≠ best heading **3 G** | **14** |
| Mohammed from Sohar | 193 | Read both paragraphs **3 G** · What is each paragraph doing? **6 G** | **9** |
| You Are What You Eat—Or Are You? | 409 | Predict from the title **2 G** · Follow a sustained argument **8 E** · Build the argument’s shape **12 G** · Small words. Important limits. **4 G** | **26** |
| Bedouin Life | 398 | Read the title **3 G** · Place the text in context **3 G** · From nomadic to settled **5 G** · Choose the headings **8 E** · Look beneath the paragraphs **5 G** · Recover the main sentence **4 G** · Unpack the noun **6 G** · Turn the passive around **3 G** · Three reading tools **2 G** | **39** |
| Electric Vehicles | 223 | Read the whole passage **4 G** · First understand the paragraphs **5 G** · Unpack the question before searching **4 G** · Follow the environmental reasoning **5 G** · Paragraph matching **5 E** · Who says what about EVs? **5 G** · Match the groups **6 E** | **34** |
| Digital Football | 366 | Read the whole passage **5 G** · What does each paragraph really say? **6 G** · You do more of the unpacking **5 G** · Small words can change the meaning **4 G** · Find the information **6 E** · Reconstruct who says what **5 G** · Match the viewpoints **6 E** · Take it into your next reading **2 G** | **39** |
| Ferrari | 319 | Choose paragraph summaries **7 G** · How claims change **5 G** · From cars to perfume **2 G** | **14** |
| Amouage | 582 | Scan for facts **4 G** · Choose paragraph summaries **7 G** · True / False / Not Given **8 E** · Sentence completion **7 E** · Matching sentence endings **7 E** | **33** |

The introduction is included with Flexible Working and the workshop reflection with Digital Football, where students encounter them. A timer keeps running while the student is away from its topic unless they pause it. Timer progress is stored in the same browser profile as workshop answers. Reset applies to the current timer alone.

## Instructional edit record

| Location | Removed or shortened |
| --- | --- |
| Workshop opening | Removed the Day 1 label, the abstract description of the lesson sequence, and the generic instructions about going back, dragging and needing a perfect answer. Kept the distinction between a paragraph’s topic and its job. |
| Flexible Working, Urban Trees and Large Language Model | Replaced repeated topic headings with “Choose a heading”. Renamed the specialist vocabulary activity to “Match terms to meanings”. |
| Urban Trees and Curitiba | Retained one optional vocabulary quiz per topic. Removed the repeated copy in the heading activity and migrated previously checked states into the surviving quiz. |
| Large Language Model and Bedouin Life | Removed the duplicate glossary from the heading activity. The LLM terms and meanings remain available via “Compare the matches”, and the Bedouin glossary remains in “From nomadic to settled”. |
| Curitiba, Mohammed from Sohar and Bedouin Life | Removed the generic lead-in to signal matching and reduced the heading instruction to “Choose a heading for each paragraph’s main job”. Reduced Mohammed’s reading prompt to “Read A, then B. What changes?” Bedouin title discovery now begins “Use the title to find what changed, where and when”. The extended title remains in the activity. Reduced the heading task instruction to “Choose a heading for paragraphs A–D”. Condensed the sentence repair directions to “Set the extra information aside. Find the main message, then put the detail back”. |
| Food | Replaced the repeated topic title with “Predict from the title”. Shortened the heading instructions to “Read A–E in order. Choose a heading that fits each paragraph’s role in the argument”. Shortened the paragraph analysis prompt to “Identify each part’s job, then compare your answers”. |
| Paragraph explorers | Removed paragraph headings when the question already identifies the paragraph. Kept the headings where they orient maps or evidence. |
| Electric Vehicles and Digital Football | Kept one optional glossary per topic in “Read the whole passage”. Removed repeated task headings and combined the repeated first-read directions into that activity. Shortened the summary, question-unpacking, rereading and claim-strength instructions. The saved EV summary is still reused in the reasoning exercise. |
| Ferrari and Amouage | Moved the full passage titles into the passage pane. Removed duplicate task headings. Shortened the claim-version prompt to “What changes in meaning with each version?”, the bridge to “Next, scan Amouage for a few facts”, and the scan to “Scan the passage for these five facts”. Summary activities use “Choose the best simple summary for each paragraph”. |
| Checking and navigation | Whole-set checking says “Attempt every item before checking”. A blank single-question check says “Choose an option to check, or show the explanation”. Removed reminders to use the topic picker after the reflection and final activity. Topic controls remain visible while scrolling. |

The passage and question data files and answer keys were left byte-for-byte intact. Authentic task directions and completion limits remain with their questions. Existing evidence, progressive reveals, notes, checking and feedback remain in the workshop.

## Local verification

- Inspected the redesigned pages in Chromium at 1440 × 900 desktop, 768 × 1024 tablet and 390 × 844 phone. Also checked 320 × 640, 844 × 390 and the 1024 × 768 split-pane boundary. At 1440 × 900 the workspace grew from 1,120 × 720 to 1,368 × 832 CSS pixels. At 390 × 844 it grew from about 358 × 675 to 369 × 740 CSS pixels.
- The current structure, mobile workspace and workspace benchmark suites passed. The structure suite checked all topics and 49 legacy position migrations, 62 individual question controls, 14 whole-task checks with evidence, and saved notes, reveals and progressive support. At the narrowest two-pane width, each usable column measured about 453 CSS pixels.
- All three DOCX fidelity suites and the answer-order regression passed.
- The timer regression verified manual start, pause and resume, zero and count-up, reset, independent topic state, pane switching, refresh during running and paused states, and the ability to check a saved answer in overtime. Existing answers and feedback survived timer reset.
- Three historical browser scripts remain out of date. `browser.cjs` expects the old opening screen as its own destination. `continuation-browser.cjs` and `luxury-browser.cjs` expect activity indices from before Food moved ahead of Bedouin Life. The same assertions fail on the original workshop. The topic-based suites exercise the current navigation, continuation and luxury activities.
