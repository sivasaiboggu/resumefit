# ResumeFit design system

ResumeFit is a document comparison workbench for someone tailoring one resume to one posting. The layout follows the pair of source documents through review, analysis, edits and export.

| Role | Value |
|---|---|
| Ink | `#192426` |
| Secondary text and control boundaries | `#4e5e60` |
| Structural rules | `#b9c5c5` |
| Desk | `#edf1f1` |
| Paper | `#fdfefe` |
| Primary action, current step and focus | `#08645e` |

Use Radley for screen headings and Barlow for everything else on the workbench. Use tabular figures on score and decision counts. Keep body measure to 65 characters, body line height at 1.55 and headings at 1.1. The exported resume uses its own document template.

Use 4 px corners on controls and 12 px corners on document surfaces. Align sections on the same centered 80 rem container. Use 8 px for related items, 16 px for local separation and 32 px between surfaces. Use Lucide with 1.5 px regular and 2 px semibold strokes. Use borders for structure. Reserve the accent fill for the primary action.

Use native controls with instant focus outlines and 44 px targets. Keep controls and document text visible during requests. Announce progress and put recovery beside the blocked action. Press feedback lasts 140 ms with ease-out, and reduced motion removes it.

Read [screen overrides](pages/workbench.md) for layout and state details.
