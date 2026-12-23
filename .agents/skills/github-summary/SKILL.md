---
name: github-summary
description: Write a concise GitHub change summary with a short overview and a bullet list of changes. Use when preparing or updating a GitHub pull request description or summarizing completed code changes.
---

# GitHub change summary

Prepare a concise summary of the changes actually made. Use the diff and relevant repository context as the source of truth; do not assume changes or claim checks that were not performed.

Always write the summary in English, regardless of the language of the conversation.

Use this format:

```markdown
### 🛠 Changes being made

[One short sentence summarizing the overall change.]

- [Specific change]
- [Specific change]

### 📸 Screenshots (optional)

If you made UI changes, what are the before an afters?
```

Keep the overview brief and list only the meaningful changes. Adapt the number of bullets to the scope; do not add empty or speculative items.
