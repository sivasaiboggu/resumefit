# ResumeFit design system

ResumeFit is a document comparison workbench for someone tailoring one resume to one posting. The layout follows the pair of source documents through review, analysis, edits and export.

Wave 3 identity: a tailor's cutting table. The workbench is a dark slate table. The resume, the job posting and each suggested change sit on it as pieces of pattern paper. Chalk blue marks the cuts, the measurements and the decisions. Diff views are pinned pattern pieces. The measuring tape under the masthead tracks the six workflow steps.

| Role | Value |
|---|---|
| Table (page background) | `#232E30` |
| Table deep (masthead underside, tape strip) | `#1A2224` |
| Pattern paper | `#F7F5EF` |
| Secondary paper | `#EFECE2` |
| Ink (body text on paper) | `#1F2422` |
| Secondary text on paper | `#5A6663` |
| Chalk marks and links on slate | `#8FC1DD` |
| Primary action, chalk text on paper | `#2E6E8E` |
| Suggested change paper | `#DCEAF2` |
| Dashed cut edges, grid lines on paper | `#9AA8A6` |
| Measuring tape ticks and numbers only | `#E8C547` |
| Errors | `#A63A2E` |
| Body text on slate | `#EDF1F1` |
| Secondary text on slate | `#A9B8B6` |

One typeface: Fraunces, weights 400, 500, 600 and 700, italics reserved for margin notes. Use tabular figures on score and decision counts. Keep body measure to 65 characters, body line height at 1.55 and headings at 1.1. The exported resume uses its own document template.

Use 4 px corners on controls and 12 px corners on document surfaces. Align sections on the same centered 80 rem container. Use 8 px for related items, 16 px for local separation and 32 px between surfaces. Use Lucide with 1.5 px regular and 2 px semibold strokes. Use borders for structure. Reserve the accent fill for the primary action.

Use native controls with instant focus outlines and 44 px targets. Keep controls and document text visible during requests. Announce progress and put recovery beside the blocked action. Press feedback lasts 140 ms with ease-out, and reduced motion removes it.

Read [screen overrides](pages/workbench.md) for layout and state details.
