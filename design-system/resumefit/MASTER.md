# ResumeFit design system

ResumeFit is a document comparison workbench for someone tailoring one resume to one posting. The layout follows the pair of source documents through review, analysis, edits and export.

Wave 11 identity: a tailor's cutting table. The workbench is a warm linen surface. The resume, the job posting and each suggested change sit on it as fitted sheets. One tailor green line marks the primary action, the score and the decisions. Measuring tape ticks under the masthead track the six workflow steps, and hairline rules do the rest of the structure. Nothing else on the page competes with the document.

| Role | Value |
|---|---|
| Linen (page background) | `#F6F1E4` |
| Cloth (sheets) | `#FBF8EE` |
| Ink (body text) | `#23201A` |
| Tailor green (primary action, score, pin marks) | `#1F4D3A` |
| Tailor green deep (primary hover, footer band) | `#16382B` |
| Secondary text | `#6B6455` |
| Hairline (rules, panel borders) | `#E3DCC8` |
| Tape tint (secondary panels, meter track) | `#EFE7CE` |
| Brass (tape end cap, pin heads only, never text) | `#A97E2F` |

Two typefaces, both self-hosted as woff2 in public/fonts: Boska 500 and 700 for display, Satoshi 400, 500 and 700 for the interface. Use tabular figures on score and decision counts. Keep body measure to 65 characters, body line height at 1.55 and headings at 1.1. The exported resume uses its own document template.

Use 2 px corners on controls and on document surfaces, the tailor's cut. Align sections on the same centered 80 rem container. Use 8 px for related items, 16 px for local separation and 32 px between surfaces. Use Lucide with 1.5 px regular and 2 px semibold strokes. Use borders for structure. Reserve the accent fill for the primary action.

Use native controls with instant focus outlines and 44 px targets. Keep controls and document text visible during requests. Announce progress and put recovery beside the blocked action. Press feedback lasts 150 ms with ease-out, and reduced motion removes movement while keeping a short opacity fade.

Motion answers an action or a state change, nothing else. Framer Motion variants drive the orchestrated sequences: suggested changes fade in one at a time at 100 ms gaps, ATS checklist items check in one at a time at 100 ms gaps, and the score ring draws in as the count lands over 400 ms. Simple hover, press and focus states stay in CSS. All motion respects prefers-reduced-motion through MotionConfig and tiered CSS fallbacks.

Read [screen overrides](pages/workbench.md) for layout and state details.
