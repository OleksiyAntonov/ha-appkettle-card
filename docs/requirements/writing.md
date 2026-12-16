<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Writing requirements

| Item | Value |
| --- | --- |
| Document | Requirement quality checklist and sentence templates |
| Product | `appkettle-card` Lovelace card |
| Version | 0.1 (draft) |
| Author | Oleksiy Antonov |
| Related | [Requirements overview](index.md), [Traceability matrix](traceability.md) |

Every new or changed requirement follows this page. Existing requirements are
rewritten only when their content changes; there is no bulk reformatting.
The quality criteria follow the characteristics of a well-formed requirement
in ISO/IEC/IEEE 29148; the sentence templates follow EARS (Easy Approach to
Requirements Syntax). The checks are applied in review; they are not yet
automated.

## Quality checklist

Check each requirement row before committing it:

| Criterion | Question |
| --- | --- |
| Necessary | Does it refine a stakeholder need (`Source`) or a higher-level requirement? Would anything be missing without it? |
| Singular | Does it state one capability or constraint? Split rows that join independent obligations with "and" or "or". |
| Unambiguous | Can it be read only one way? Avoid vague words such as *fast*, *user-friendly*, *appropriate*, *if possible*, *etc.* and *and/or*. |
| Verifiable | Can its `Verif.` method (T, I, A or D) prove it? Quantify limits with units (for example 10 s, 40–100 °C). |
| Implementation-free | Does it state what is required, not how? Name code elements only in the Traceability section or when they are a real constraint. |
| Feasible | Can it be met with the Home Assistant frontend and the integration's entities ([constraints](constraints.md))? Otherwise mark it `Open` and link the open point. |
| Complete | Does it name the trigger, the condition and the expected response, including the error case where one exists? |
| Consistent | Does it contradict another requirement, the design or a system requirement it refines? |
| Correctly owned | Is it within card scope here, with system needs and safety requirements only in the system repository? Omit the redundant Owner column. |
| Traceable | Has it a new, never reused ID, a Traceability row with design element and verification, and an updated matrix (`make traceability`)? |

Use **shall** for a mandatory requirement, **should** only for a
recommendation, and plain present tense for facts and constraints. Priority
(Critical, High, Medium, Low) is recorded in its own column, not in the wording.

## Sentence templates (EARS)

| Pattern | Template | Example |
| --- | --- | --- |
| Ubiquitous | The \<system\> shall \<response\>. | The card shall load as a single JavaScript module without runtime dependencies. |
| Event-driven | When \<trigger\>, the \<system\> shall \<response\>. | When Home Assistant passes a new state object, the card shall update its content. |
| State-driven | While \<state\>, the \<system\> shall \<response\>. | While the configured entity is unavailable, the card shall show it as unavailable. |
| Unwanted behaviour | If \<unwanted condition\>, then the \<system\> shall \<response\>. | If the configuration is not an object, then the card shall raise an error that Home Assistant can show. |
| Optional feature | Where \<feature is included\>, the \<system\> shall \<response\>. | Where a keep-warm entity is configured, the card shall show its remaining time. |
| Complex | Combine the keywords in the order Where, While, When/If. | While the kettle is on the base, when the user presses Boil, the card shall call the boil button once. |

Templates are a guide, not a goal: keep a clearer existing wording rather
than forcing a pattern onto it. The examples illustrate the form; the
requirement documents remain authoritative.
