This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend stores CRM data in Supabase Postgres through SQLAlchemy Core and Psycopg. Alembic applies versioned schema migrations at startup. A new database receives sample data. Tests use temporary SQLite databases.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

Supabase Auth provides email and password sign-in. The browser uses the Supabase JavaScript client, and FastAPI verifies API tokens with Supabase Auth. Render runs a single Docker web service with FastAPI serving the built frontend and API.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm run dev:fixture` starts an isolated app for UI review
- `npm run build` and `npm start` run the built app locally
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the explicitly selected development database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course guide for the development workflow, including stage prompts and worked examples.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.
