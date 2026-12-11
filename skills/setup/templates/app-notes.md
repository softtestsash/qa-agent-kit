# App notes for QA: <app name>

What the QA agent and the test-authoring skill need to know about this product that isn't in the
code. Keep it short and current: both read it at the start of every task. Any section you can't
fill yet keeps its prompt.

**Last reviewed:** <YYYY-MM-DD> by <name>

## What it is

<Two or three lines: what the product does, who uses it.>

## Words we use

| Term | Means | In the code / API it's called |
| ---- | ----- | ----------------------------- |
| <e.g. Workspace> | <a customer's account> | <`organisation`, `/api/orgs`> |

## Core flows

The flows where a defect costs the most: money, data integrity, permissions and tenant isolation,
consent and personal data, anything sent outside the product. `qa-plan` treats a change that
touches one of these as higher risk, and asks the domain questions listed here.

| Flow | Why it hurts when it breaks | Questions to ask of any change touching it |
| ---- | --------------------------- | ------------------------------------------ |
| <e.g. Checkout> | <customers charged wrongly> | <Which currencies? What happens to orders in flight?> |

## Roles

The `auth.roles` in profile.json, and what each can see and change. Note which roles don't exist
in some environments.

| Role | Can | Can't |
| ---- | --- | ----- |
| admin | | |

## Key entities and their states

<For each core entity: the states it moves through and what moves it (e.g. Order: draft →
submitted → paid → shipped; cancel only before paid).>

## API

<Base path, style (REST / GraphQL / JSON-LD), ID format, how auth works (cookie / bearer), any
versioned paths. Endpoints that are slow or asynchronous.>

## UI

<Framework and component library, URL structure, overlays and toasts that behave unusually,
product tours or chat widgets that get in the way.>

## Shared environments

<Who else uses the staging environments, CI included. Data that changes under you. Anything that
must never be changed, even on staging.>

## Things that reach the outside world

<Emails, webhooks, deliveries to customer systems, payment sandboxes. What's safe to trigger on
staging and what isn't.>
