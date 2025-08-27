# Scaffolder Monorepo

A monorepo scaffolder built with [Turborepo](https://turbo.build/) and [Next.js](https://nextjs.org/).

## Structure

```
monorepo/
├── apps/
│   └── app1/                # Next.js application
├── packages/                # Shared packages (for future use)
├── package.json            # Root package.json with workspaces
└── turbo.json              # Turborepo configuration
```

## Getting Started

1. Install dependencies:
   ```bash
   yarn install
   ```

2. Start the development server:
   ```bash
   yarn dev
   ```

3. Build all apps:
   ```bash
   yarn build
   ```

## Apps

### app1
A Next.js application featuring:
- Interactive button with click counter
- Sample image display
- Dynamic label showing button click count
- Modern, responsive UI

## Available Scripts

- `yarn dev` - Start development servers for all apps
- `yarn build` - Build all apps for production
- `yarn lint` - Run linting for all apps
- `yarn clean` - Clean build artifacts

## Technologies

- **Turborepo** - Monorepo management
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **ESLint** - Code linting
