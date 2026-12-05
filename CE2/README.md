# CE2 — FlowForge Backend API (MVC Architecture)

Continuous Evaluation 2 deliverable containing the Express 5 + MongoDB (Mongoose) backend organized in MVC layout:

- **Models (`models/`):** `User.js`, `Task.js`, `Activity.js`, `Attachment.js`, `AttachmentBlob.js`
- **Controllers (`controllers/`):** `healthController.js`, `authController.js`, `tasksController.js`, `attachmentsController.js`, `studioController.js`
- **Routes (`routes/`):** `auth.js`, `tasks.js`, `attachments.js`, `studio.js`
- **Views (`views/` & `frontend.js`):** `frontendView.js` (serves `FE/dist` React SPA at `/` and `CE1/` legacy HTML/CSS/JS at `/legacy/`)
- **Middleware (`middleware/`):** `auth.js` (HttpOnly JWT verification), `owner.js`
- **Services (`services/`):** Registration, login, JWT sessions, transactional mutations, board undo/reset history, dependency/prerequisite rules, file uploads/downloads, studio insights & aggregation pipelines
- **Entrypoints:** `app.js`, `index.js`, `config.js`, `database.js`
