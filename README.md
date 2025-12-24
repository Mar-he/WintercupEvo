# Wintercup EVO - Tournament Planner

A modern desktop and browser-based tournament planner for mixed volleyball/football tournaments with intelligent team group assignment and match scheduling.

## Features

- 🎲 **Random Team Assignment**: Animated dice roll for fair team distribution
- 📊 **Multiple Views**: Card, Table, and Bracket visualization options
- 💾 **Auto-Save**: All data persisted to local SQLite database
- ⚡ **Offline First**: No server required - fully functional offline
- 🎨 **Modern UI**: Built with React, TypeScript, and TailwindCSS

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Desktop**: Electron
- **Styling**: TailwindCSS
- **Database**: SQLite3
- **Build Tool**: Vite
- **Routing**: React Router v6

## Getting Started

### Development

1. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

2. Run in browser mode:
   \`\`\`bash
   npm run dev
   \`\`\`

3. Run as Electron app:
   \`\`\`bash
   npm run electron
   \`\`\`

### Production Build

Build for desktop:
\`\`\`bash
npm run electron:build
\`\`\`

This will create distributable packages in the `dist` folder.

## How to Use

1. **Setup Page**: 
   - Enter tournament name
   - Set number of teams and groups
   - Customize team names

2. **Roll Page**:
   - Roll the dice to randomly assign teams to groups
   - Watch the animated assignment process
   - Track progress as teams are distributed

3. **Results Page**:
   - View final groups and team assignments
   - See round-robin match schedules
   - Switch between Card, Table, and Bracket views

## Project Structure

\`\`\`
WintercupEvo/
├── src/
│   ├── components/       # Reusable React components
│   ├── context/          # React Context (state management)
│   ├── models/           # TypeScript interfaces
│   ├── pages/            # Main page components
│   ├── services/         # Database and utility services
│   ├── App.tsx           # Main app component
│   └── main.tsx          # Entry point
├── electron/             # Electron main process
├── public/               # Static assets
└── dist/                 # Build output
\`\`\`

## License

MIT
