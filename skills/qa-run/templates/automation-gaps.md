# Automation coverage gaps: <title>

Source run: `<runDir>` · Framework: <profile automation.framework> · Method:
`references/automation-lookup.md`

## Summary

| Covered | Partial | Missing |
| ------- | ------- | ------- |
| n       | n       | n       |

## Gap list

| #   | Behaviour                                         | Status                      | Existing coverage        | Priority |
| --- | ------------------------------------------------- | --------------------------- | ------------------------ | -------- |
| G1  | <observable behaviour, phrased as "should …">     | Covered / Partial / Missing | `<spec file>:42` or —    | P0/P1/P2 |

## Proposals (Partial and Missing only)

### G1: should <behaviour>

- **Spec:** `<path following the project's layout>` (new | extend existing)
- **Page object:** `<pageObjectsDir>/<…>` (reuse | new)
- **API helpers:** reuse `<existing helper>`, new `<create helper>` → `POST <app.apiPathPrefix>…`
- **Selectors seen:** `<selectors.attribute>="…"`; **no test attribute on:** <elements that need a
  front-end change>
- **Test data:** <factory / fixture; emails per testData.emailPattern>
- **Assert on:** <UI state and/or the API response field>
- **Notes:** <setup cost, flakiness risks, env dependencies (flags that must be on)>

## Prerequisites for automating this area

<e.g. new API helpers needed, a feature flag that must be on in CI environments, missing test
attributes.>
