# Developer Portfolio — Node.js + Handlebars + MySQL

A responsive portfolio starter built with Express, Handlebars (`.hbs`), and MySQL. Project cards are loaded from the database.

## Setup

1. Install Node.js and MySQL.
2. Create the database and sample projects:
   ```bash
   mysql -u root -p < database.sql
   ```
3. Copy `.env.example` to `.env` and fill in your MySQL credentials.
4. Install dependencies and start:
   ```bash
   npm install
   npm run dev
   ```
5. Visit http://localhost:3000

## Add your projects

Insert a row into the `projects` table. `tech_stack` is a comma-separated list.
```sql
INSERT INTO projects (title, description, tech_stack, project_url, github_url, featured)
VALUES ('My App', 'What it does and who it helps.', 'Node.js,Express,Handlebars,MySQL',
        'https://your-demo-url', 'https://github.com/you/repo', 0);
```

Replace the sample contact email, GitHub, LinkedIn links, initials, intro, and project URLs in `views/home.hbs` and `views/layouts/main.hbs`.

## Deployment notes

Deploy the Node app to a Node-compatible host and MySQL to a managed MySQL provider. Configure environment variables on the host; never commit `.env` or database credentials. Update `project_url` values to your deployed demos. The starter intentionally has no public admin upload form: project details are managed directly in MySQL to avoid exposing an insecure upload endpoint.


## Admin dashboard

This version includes a protected admin area at `/admin` for creating, editing, deleting, and featuring projects, including image uploads.

1. Install dependencies with `npm install`.
2. Create a bcrypt password hash:
   ```bash
   node -e "require('bcryptjs').hash('YOUR_STRONG_PASSWORD', 12).then(console.log)"
   ```
3. Set these in `.env`:
   ```env
   ADMIN_USERNAME=your_admin_name
   ADMIN_PASSWORD_HASH=paste_the_bcrypt_hash_here
   SESSION_SECRET=use_a_long_random_secret
   ```
4. Sign in at `http://localhost:3000/admin/login`.

For production, use HTTPS, a long unique `SESSION_SECRET`, a strong admin password, and a persistent session store rather than Express's default in-memory session store. Keep `.env` private. Uploaded images are saved in `public/uploads`; use persistent storage if your hosting provider has an ephemeral filesystem.


## Developer technology profile

The portfolio itself is built with Node.js, Express, Handlebars, and MySQL. The public profile separately highlights the developer's broader technologies: JavaScript, TypeScript, React, Vite, Next.js, Node.js, Express, NestJS, Python, C#/.NET, PHP, MySQL, PostgreSQL, SQL Server, Git, GitHub, Docker, AWS, React Native, Kotlin, and Swift. Edit `views/home.hbs` to tailor this list to each role or project.


## TiDB Cloud / SSL deployment

For TiDB Cloud Serverless, configure these environment variables in your hosting provider (for example, Render):

- `DB_HOST`: the TiDB cluster hostname (hostname only; do not include `https://`).
- `DB_PORT`: `4000`
- `DB_USER`, `DB_PASSWORD`, `DB_NAME`: the values from TiDB Cloud.
- `DB_SSL`: `true`
- `DB_SSL_CA`: optional path to the CA certificate if your TiDB connection details require a downloaded CA file. Leave it unset when the Node.js runtime's trusted certificate store is sufficient.

For local MySQL, normally use `DB_PORT=3306` and `DB_SSL=false`. The Express MemoryStore warning is separate from the database TLS issue; for production, configure a persistent session store before relying on admin login sessions at scale.

After changing `package.json`, run `npm install` locally and deploy the updated lockfile/package files. On Render, add the variables under **Environment** and redeploy. Do not commit real database credentials or certificate private keys to Git.
