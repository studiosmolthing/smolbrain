---
name: create-diagram
description: Create clear architecture and sequence diagrams as editable Mermaid source and rendered PNG, using the StudioSmolthing pastel visual style.
---

# Create a diagram

- Use one question per figure; separate overall, frontend, backend and detailed sequence views.
- Number message steps, label arrows with meaning and explain the flow below the figure.
- Use white cards/background, blue-grey outlines, dark legible text and Pastel fills: mint `#B2E0D4`, green `#DFF0C4`, peach `#F7D3B5`, rose `#EFA9A6`, coral `#E67F8C`. Lightly tint sequence phases; use labels as well as color.
- Render the `.mmd` source to a matching `.png` using Mermaid CLI. Do not hand-edit the generated PNG.
- Use meaningful numbered filenames. Check all Mermaid sources parse, the image text is readable, and it matches the actual contract.
- Keep examples synthetic and avoid private links or confidential details.
