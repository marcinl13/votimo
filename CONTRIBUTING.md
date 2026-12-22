# Contributing

## Commit messages

Every commit must follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>[optional scope]: <description>
```

Use an appropriate type such as `feat`, `fix`, `docs`, `test`, `refactor`, `build`, or `chore`. Keep the description concise and imperative.

Examples:

```text
feat(rooms): add guest room joining
fix(polls): reject duplicate votes
docs: describe local Convex setup
```

## Merge request and pull request descriptions

Every MR/PR must have a description prepared using the `github-summary` skill available in the contributor's environment. Keep it in English, describe only changes actually made, and include screenshots when useful for UI changes.

Use this structure:

```markdown
### 🛠 Changes being made

[One short sentence summarizing the overall change.]

- [Specific change]

### 📸 Screenshots (optional)

[Before and after screenshots for UI changes.]
```

## Validation

Before opening an MR/PR, run the checks relevant to the change. For application changes, run `pnpm run check`, `pnpm run lint`, and the focused tests.
