# Test data

Read this when creating or editing fixtures (`automation.fixturesDir`) or factories
(`automation.factoriesDir`).

## The rule

**No hard-coded test data in spec files.** No literal emails, names, passwords, IDs or
user-generated strings. Data comes from one of two places:

| Source               | Use for                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------- |
| **Static fixtures**  | Error messages, dropdown options, role labels, mock API responses: anything fixed between runs |
| **Factories**        | Entity data (users, projects, invoices): anything that must be unique per run                  |

Credentials come from the environment or secret store the project already uses (the profile's
`auth.credentials`), never from a fixture or a spec.

## Fixtures

JSON files, camelCase keys, values exactly as the UI shows them. When the copy changes, update the
fixture, not twenty specs.

```json
// <fixturesDir>/error-messages.json
{
  "invalidEmailFormat": "Please enter a valid email address",
  "incorrectCredentials": "Invalid email or password",
  "requiredField": "This field is required"
}
```

Give every fixture an interface and load it typed. Don't scatter `as Record<string, string>`.

## Factories

Factories make realistic, random data on every run with `@faker-js/faker`. Random data stops
tests colliding with existing data and stops them passing only for one lucky value.

```ts
// <factoriesDir>/user.factory.ts
import { faker } from '@faker-js/faker';
import { testEmail } from './test-email'; // see "Email addresses" below

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'member' | 'viewer';
}

const build = (overrides: Partial<CreateUserPayload> = {}): CreateUserPayload => ({
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  email: testEmail(),
  role: 'member',
  ...overrides,
});

export const userFactory = {
  build,
  buildAdmin: (o: Partial<CreateUserPayload> = {}) => build({ role: 'admin', ...o }),
  buildList: (n: number, o: Partial<CreateUserPayload> = {}) =>
    Array.from({ length: n }, () => build(o)),
};
```

### Overrides

Override only what the test is about; leave the rest random:

```ts
const viewer = userFactory.build({ role: 'viewer' });
const longName = userFactory.build({ firstName: 'Bartholomew-Christopher' });
```

### Email addresses

Apps send real email. A random `faker.internet.email()` can hit a real domain, and bounces can get
the sending account suspended. Generate every recipient address through **one** helper
(`testEmail()` above) that follows the profile's `testData.emailPattern` (for example an
email-simulator or a catch-all test domain). Only a test that must actually read the message uses a
real inbox, and it says so in a comment.

### Unique names

Faker can repeat itself. Where a name must be unique (a project name with a uniqueness rule, a
search the test filters on), add a short unique suffix in the factory rather than hoping.

### Spreadsheets and CSVs

When a test checks an exported file, compare typed values, not display strings: spreadsheet
libraries read numeric cells as numbers, and a date may come back as a serial number.

## Rules

```
✓ Entity data → factory              ✓ Static copy, options → fixture
✓ Override only what matters         ✓ build() fresh per test, in the per-test hook
✓ Pass data into page objects as parameters

✗ Literal emails, names, passwords or IDs in specs
✗ Literal UI copy in assertions (use a fixture)
✗ Faker called directly in a spec (go through a factory)
✗ Data generated inside a page object
✗ One factory result reused across tests
```
