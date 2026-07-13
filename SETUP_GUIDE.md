# Setup Guide for Vibe Application

This guide will help you set up all required services to fix authentication and 500 internal errors.

## Required Services

### 1. PostgreSQL Database
The application uses PostgreSQL for data storage.

**Option A: Local PostgreSQL**
1. Install PostgreSQL from https://www.postgresql.org/download/
2. Create a database: `createdb vibe_db`
3. Update your .env file with: `DATABASE_URL="postgresql://postgres:your_password@localhost:5432/vibe_db"`

**Option B: Neon (Free Cloud PostgreSQL)**
1. Go to https://neon.tech and create a free account
2. Create a new project
3. Copy the connection string
4. Update your .env file with the connection string

### 2. Clerk Authentication
Clerk handles user authentication.

1. Go to https://clerk.com and create a free account
2. Create a new application
3. Copy the following keys from your Clerk dashboard:
   - Publishable Key (starts with `pk_`)
   - Secret Key (starts with `sk_`)
4. Update your .env file:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_your_key_here"
   CLERK_SECRET_KEY="sk_your_key_here"
   ```

### 3. OpenAI API Key
Required for AI code generation.

1. Go to https://platform.openai.com/api-keys
2. Create an API key
3. Update your .env file: `OPENAI_API_KEY="sk-your-key-here"`

### 4. E2B API Key
Required for code execution sandbox.

1. Go to https://e2b.dev and create a free account
2. Get your API key from the dashboard
3. Update your .env file: `E2B_API_KEY="your-key-here"`

### 5. Inngest
Required for background job processing.

**For Development:**
You can run without an Inngest account by using the dev server:
```bash
npm run dev:all
```

**For Production:**
1. Go to https://inngest.com and create an account
2. Create a new app
3. Get your event key
4. Update your .env file: `INNGEST_EVENT_KEY="your-key-here"`

## Setup Steps

1. Copy the example environment file:
   ```bash
   copy env.example .env
   ```

2. Edit the .env file and fill in all the required values from above

3. Install dependencies (if not already done):
   ```bash
   npm install
   ```

4. Set up the database:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. Start the development servers:
   ```bash
   npm run dev:all
   ```

This will start both Next.js (port 3000) and Inngest dev server.

## Troubleshooting

### "Not authenticated" Error
- Make sure you're signed in at http://localhost:3000/sign-in
- Check that your Clerk keys are correct in .env
- Clear your browser cookies and try again

### 500 Internal Server Error
- Check that PostgreSQL is running and accessible
- Verify all API keys are set correctly
- Make sure you're running `npm run dev:all` (not just `npm run dev`)
- Check the terminal for specific error messages

### Inngest Errors
- If you see "Inngest is not configured", run `npm run dev:all`
- For local development, you don't need INNGEST_EVENT_KEY set
- The dev server will handle Inngest automatically

### Database Connection Errors
- Verify PostgreSQL is running
- Check your DATABASE_URL is correct
- Make sure the database exists
- Try running `npx prisma db push` again

## Quick Start (Minimal Setup)

If you want to test without all services, you can:

1. Set up Clerk (required for authentication)
2. Set up PostgreSQL (required for data storage)
3. Leave other keys empty for now (features won't work but app will load)

Then run:
```bash
npm run dev
```

Note: Code generation features won't work without OpenAI, E2B, and Inngest.
