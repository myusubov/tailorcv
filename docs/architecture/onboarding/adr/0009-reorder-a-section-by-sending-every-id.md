# ADR 0009: Reorder a Section by Sending Every Id

- **Status:** Accepted
- **Date:** 2026-12-31
- **Domain:** docs/architecture/onboarding/
- **Related changelog entry:** [changelog.md](../changelog.md#edit-headline-summary-and-skill-groups-backend)

---

## Context

A skill group's order is an integer `position` with no unique constraint. Changing one group's position alone leaves two groups with the same number.

## Decision

`PUT /api/v1/resumes/:id/skills/order` takes the ids of all the resume's skill groups in their new order, and the server sets each position to its place in the list, starting at 0.

Rules a change must keep:

- A list that does not hold exactly the resume's groups is a 409 "Your skill groups changed. Try again." and changes nothing. A repeated id counts once.
- Only this endpoint moves a group: the update endpoint does not accept `position`.

## Considered Options

| Option                        | Tradeoff                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| Send every id (chosen)        | Every move is handled the same way, and a stale tab is refused. Writes every group.           |
| Send one group's new position | Writes fewer rows, but moving up and moving down shift different groups and need extra cases. |
| Send the id to move after     | A small request, but the server still has to renumber the groups in between.                  |

## Consequences

- Deleting a group leaves a gap in the positions until the next reorder. Create takes the highest position plus one.
- Since 2027-01-01 projects and spoken languages follow the same rules, and experiences, educations and certifications since 2027-01-02, each with its own 409 message. The check is `checkOrder` in `resume-order.service.ts`.

## References

- `apps/backend/src/services/resume-skills.service.ts` (`reorderSkillGroups`)
- `apps/backend/src/routes/resume-skills.router.ts`
