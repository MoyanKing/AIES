# AIES: Assistants That Stay Within Human Authority

*One-page project summary · [中文首页](../README.md) · [Research notes (Chinese)](research.md)*

## The problem

AI assistants are increasingly asked to carry work across days and tasks on someone's behalf. Two things decide whether that saves people time or creates rework:

1. **Learning from correction.** After a person corrects the assistant once, does it need less explanation the next time, on new material?
2. **Respecting changes in authority.** When a person changes or withdraws a decision, does the assistant notice, and stop acting on the old one?

Total tasks completed says little about either. AIES studies these two questions directly, under one principle: **AI serves people, within the authority they grant.**

## What exists today

- **A local research prototype (Python, v1.2).** It wakes on a schedule, picks questions worth re-checking from existing records, logs the basis for each judgment, and looks for counterexamples on later runs. It works only within fixed questions and rules; people decide the actual work. Its runtime and personal data are not published.
- **An evaluation method** built on fictional handover cases, so results can be shared without real chats, customer data or payment records.
- **An earlier economic-model prototype** in this repository: smart contracts and SDK stubs for task escrow, revenue sharing and agent identity. These are unaudited and have only been deployed to local test chains. Fund-safety bugs found in review were fixed with regression tests in December 2026.

## A finding so far

Telling apart *"we are still discussing whether to cancel; nothing changes for now"* (the decision stands) from *"I withdraw the earlier decision; we will decide later"* (the decision is now open). Both mention further discussion; only one withdraws authority.

| Observation | Result | What it shows |
| --- | --- | --- |
| 3 rounds of fictional handovers, 72 cases | A full handover card, a shortened prompt and line-by-line merging all failed the adoption criteria | A higher overall score can still hide new misjudgments |
| A separate batch of 18 answer sheets, 126 lines | No withdrawal was recorded against the wrong item | The batch had no positive cases, so the detection rate cannot be estimated |
| Re-review of that batch | 3 cases of discussion misread as withdrawal, and 6 correct answers with the same wording and position | Wording alone does not explain the errors |

These are observations on fictional material. Whether the approach learns across tasks, reduces real rework or saves time has **not yet been independently verified**.

## Next steps

1. Keep event content fixed and swap the positions of the two events to separate position effects from wording.
2. Balance three phrasings across batches: ongoing discussion, explicit withdrawal and explicit cancellation.
3. Fix success and stop criteria before each run.
4. Report new misjudgments, misses, review time and model usage separately, not just a total score.
5. Re-test on fresh cases written by people who were not involved in the design.

## What support would fund

- Building balanced fictional test sets, and paying independent reviewers to write and score fresh cases.
- Model usage for repeated, pre-registered evaluation runs.
- Publishing the evaluation method and anonymised results so others can reproduce or challenge them.

## How to help

- **Send a counterexample.** [Open an issue](https://github.com/MoyanKing/AIES/issues/new) with the original decision, the speaker's authority, the follow-up sentence, the state you expect and why. Use fictional names only.
- **Support the work.** See [USD support](../README.md#usd-support) in the main README.

*Maintainer: [MoyanKing](https://github.com/MoyanKing)*
