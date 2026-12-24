# Requirements — BFF German CBT

Confirmed functional and non-functional requirements, roles, and acceptance criteria. Unresolved items are explicitly marked.

## Roles & Permissions

| Capability | Admin | Teacher | Student |
| --- | :---: | :---: | :---: |
| Sign up / Login / OTP verify / Password reset | Yes | Yes | Yes |
| Manage users (create, edit, role, approve/reject) | Yes | No | No |
| Create/update batches & assign students/teachers | Yes | No | No |
| Manage test categories & assign tests | Yes | No | No |
| Upload test ZIP packages | Yes | No | No |
| View/edit/validate/publish/unpublish/archive papers | Yes | Yes | No |
| View assigned batches & student roster | All | Assigned only *(planned API)* | Enrolled only *(planned API)* |
| Schedule/monitor exam sessions | Planned | Planned | View assigned *(planned)* |
| Evaluate writing submissions | Planned | Planned | View released results *(planned)* |
| Take practice tests & exams | No | No | Yes (approved accounts) |

## Functional Requirements

1. **Authentication & Onboarding**
   - Email/username login, signup with email OTP verification, forgot/reset password via OTP.
   - New students remain `pending` until an Admin approves them; pending students see approval status screen.
2. **Admin Portal**
   - User management (create, edit, status approve/reject, role switch).
   - Batch management (create, edit timing, add/remove students and teachers).
   - Category management and assigning test papers to categories.
   - Test library management (upload ZIP, validate, edit questions/sections, publish/unpublish/archive, post-publish corrections).
3. **Teacher Portal**
   - Sidebar + top navbar matching Admin shell.
   - Dashboard with KPIs (`My students`, `Live exams`, `Writing to review`), action queue, and module performance.
   - Modules planned to be wired: `My batches`, `My students`, `Exam sessions`, `Test library`, `Question bank`, `Writing review`, `Results`, `Analysis`, `Practice history`.
4. **Student Portal**
   - Sidebar + top navbar matching Admin shell.
   - Dashboard with KPIs (`Available practice`, `Upcoming exams`, `Average score`), next scheduled exam, continue preparing cards, and module performance.
   - Modules planned to be wired: `My courses`, `Assigned exams`, `My results`, `Attempt history`, `My performance`.
   - Working `Practice tests` (launches `TestSelectionPage`) and `My profile`.

## Non-Functional Requirements

- **Backend as source of truth:** All authorization and business rules enforced server-side.
- **No unnecessary complexity:** Prefer clean REST endpoints; real-time sync strategy to start with refresh-on-mount/focus (Socket.IO / push not yet implemented).
- **Consistent UI theme:** Shared portal shell (`portal.css`), crisp auth split-screen with zero outer scrolling (`auth.css`).

## Unresolved Requirements

- Exact rules for exam attempt limits, retakes, and late-entry windows.
- Whether real-time updates require Socket.IO or polling/focus-refresh.
- Writing evaluation rubric & grading workflow details.
- Notification requirements (email/in-app) when batches or exam sessions are assigned.
