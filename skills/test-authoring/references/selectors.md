# Selectors

Read this when writing or reviewing any locator. Examples use `data-testid`; use the project's
**test attribute** (`selectors.attribute` in the profile) instead. Syntax for each framework is
in the framework pack.

## Priority order

Use the highest one available. Stop at the first that works; don't skip levels.

1. **The test attribute**: `[data-testid="login-submit-button"]`
2. **Accessible role or visible text, scoped to a container**: the button named "Cancel" inside
   the confirm dialog
3. **CSS class or tag**: last resort only, with a comment saying why

Playwright users: `getByRole` with a name is a strong level 2 and is often better than text alone,
because it also checks the element is what it claims to be. It's still below the test attribute,
because names get reworded and translated.

## 1. The test attribute (preferred)

It exists only for tests, so it survives restyling and restructuring.

### Naming values

```
<page-or-component>-<element-description>-<element-type>

login-email-input
login-submit-button
dashboard-user-menu-dropdown
checkout-total-price-label
nav-home-link
```

- lower-case kebab-case; no camelCase or underscores
- end with the element type (`-input`, `-button`, `-link`, `-label`, `-dropdown`, `-row`)

If the project already uses a different convention, follow the project and don't mix the two.

### When the attribute is missing

Don't invent one in a test. Use level 2, and record the gap: a `// TODO: needs <attribute> on
<element>` in the page object, and a line in your summary so someone can ask for it in the app.
Some apps render the attribute wrongly (for example a literal `[object Object]` from a template
binding bug). That's an app bug worth reporting, not a value to select on.

## 2. Role or visible text (fallback)

Use only when there's no test attribute and you can't add one (for example a third-party widget).

- **Scope it** to the smallest container that makes it unique. Unscoped text matches the first
  "Edit" on the page, which isn't always the one you meant.
- **Static text only.** Never select on dynamic or personalised text ("Welcome, John") or on text
  that is translated per locale unless the test pins the locale.
- Text you assert or select on comes from a fixture, not a literal (see test-data.md).

## 3. CSS class or tag (last resort)

Classes change whenever someone restyles. Use one only when there is no test attribute, role/text
can't identify the element uniquely, and you can't add an attribute. Always comment why:

```ts
// TODO: no test attribute on the third-party date picker; replace when one is added
private readonly selectedDay = '.react-datepicker__day--selected';
```

Component-library classes (`.mat-mdc-option`, `.MuiMenuItem-root`) are still classes: they change
between library major versions. Where the library renders proper ARIA roles (`option`, `menuitem`,
`switch`), prefer the role.

## Never

- XPath, in any form
- tag plus index (`input` nth 2) and structural `:nth-child` selectors
- `#id` and `[name=…]`: implementation details that change without notice
- a selector that depends on the order of rows unless the test controls that order

## Scoping

Always scope to the smallest container that makes the target unambiguous: find the card, then the
edit button inside it. When a list re-renders while you iterate over it (live updates, polling), a
held reference goes stale. Re-query inside the retrying assertion rather than looping over a
stored list. See the framework pack.

## Interactive controls that move under you

Component libraries change their DOM between versions. Two patterns that have bitten real suites:

- A toggle or checkbox whose clickable area moved from the host element to an inner
  `button[role=switch]` or a `<label>`. Clicking the host's centre then hits dead space. Target
  the element with the role, not the wrapper.
- An overlay (select options, menus, date pickers) renders outside the component, at the end of
  `<body>`. Scope to the overlay panel, not to the component that opened it.

## Before writing a new selector

1. Does the element already have the test attribute? Check the live page or the app source.
2. Is there a page object for this page already?
3. Is this selector already defined in it?

Every selector is defined once, in a page object, and referenced from everywhere else.
