# ResumeFit design system

ResumeFit is a document comparison workbench for someone tailoring one resume to one posting. The layout follows the pair of source documents through review, analysis, edits and export.

Wave 4 identity: a print shop in bright daylight. The workbench is a bright proof paper surface. The resume, the job posting and each suggested change sit on it as proof sheets. One thread red line marks the primary action, the score and the decisions. Ruler ticks under the masthead track the six workflow steps, and hairline rules do the rest of the structure. Nothing else on the page competes with the document.

| Role | Value |
|---|---|
| Paper (page background, sheets) | `#FBF8F1` |
| Ink (body text) | `#211E1A` |
| Thread red (primary action, score, stitch marks) | `#9B2C2C` |
| Thread red deep (primary hover) | `#7F2424` |
| Secondary text | `#6E675C` |
| Hairline (rules, panel borders) | `#E6DFD2` |
| Ruler tint (secondary panels, meter track) | `#F1EAD9` |

One typeface: Source Serif 4, weights 400, 600 and 700, italics reserved for margin notes. Use tabular figures on score and decision counts. Keep body measure to 65 characters, body line height at 1.55 and headings at 1.1. The exported resume uses its own document template.

Use 4 px corners on controls and 12 px corners on document surfaces. Align sections on the same centered 80 rem container. Use 8 px for related items, 16 px for local separation and 32 px between surfaces. Use Lucide with 1.5 px regular and 2 px semibold strokes. Use borders for structure. Reserve the accent fill for the primary action.

Use native controls with instant focus outlines and 44 px targets. Keep controls and document text visible during requests. Announce progress and put recovery beside the blocked action. Press feedback lasts 150 ms with ease-out, and reduced motion removes movement while keeping a short opacity fade.

Motion answers an action or a state change, nothing else. Framer Motion variants drive the orchestrated sequences: suggested changes fade in one at a time at 100 ms gaps, ATS checklist items check in one at a time at 100 ms gaps, and the score ring draws in as the count lands over 400 ms. Simple hover, press and focus states stay in CSS. All motion respects prefers-reduced-motion through MotionConfig and tiered CSS fallbacks.

Read [screen overrides](pages/workbench.md) for layout and state details.
