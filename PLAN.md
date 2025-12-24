# Wintercup EVO - Tournament Planner

## Project Overview
A modern desktop and browser-based tournament planner for mixed volleyball/football tournaments with intelligent team group assignment and match scheduling.

## Tech Stack
- **Frontend:** React 18 + TypeScript
- **Desktop:** Electron with electron-builder
- **Styling:** TailwindCSS
- **State Management:** React Context API
- **Persistence:** SQLite3 (local database)
- **Build Tool:** Create React App with custom Electron integration
- **Routing:** React Router v6

## Key Features
✅ Setup page: Configure tournament (team count, group count, team names)
✅ Roll page: Fancy animated dice with sound to assign teams to groups
✅ Results page: Display groups and round-robin match schedule (3 visualization options)
✅ Auto-save after every action to SQLite
✅ Balanced team distribution algorithm
✅ No server required - fully offline capable

## Architecture

### Data Model (TypeScript Interfaces)
```
Tournament
├── id: number
├── name: string
├── totalTeams: number
├── totalGroups: number
├── createdAt: Date
└── updatedAt: Date

Team
├── id: number
├── tournamentId: number
├── name: string
├── groupId: number | null
└── assignedAt: Date | null

Group
├── id: number
├── tournamentId: number
├── name: string
├── teams: Team[]

Match
├── id: number
├── groupId: number
├── team1Id: number
├── team2Id: number
├── status: 'pending' | 'in_progress' | 'completed'
```

### SQLite Schema
- tournaments table
- teams table
- groups table
- matches table (auto-generated from group composition)

### State Management (Context)
- TournamentContext: Global tournament state
- Auto-save hook: Persists state changes to SQLite immediately
- Persistence service: Handles all database operations

## Pages

### 1. Setup Page
- Input: Team count, Group count
- Input: Team names (editable list)
- Validation: 1+ teams, 1+ groups
- Action: Create tournament → Save to SQLite → Navigate to Roll page
- Calculation: Display how many teams per group (with remainder info)

### 2. Roll Page
- Display: Remaining unassigned teams
- Display: Current group distributions
- **Dice Animation:** 
  - 3D spinning dice with numbers
  - Sound effect on roll
  - Dramatic number reveal
  - Team → Random group assignment
  - Visual feedback animation
- Action: Roll button assigns next team
- When all teams assigned: "Next" button to Results page

### 3. Results Page
- Display filled groups with team lists
- Display round-robin matches per group
- **Visualization Options** (user selectable):
  1. Card view: Groups as cards, matches as list below
  2. Table view: Groups and matches in table format
  3. Bracket view: Visual bracket representation per group
- Match list: Team A vs Team B (no scheduling order yet)

## Implementation Checklist
- [ ] Step 1: Project initialization (CRA + Electron + dependencies)
- [ ] Step 2: TypeScript model & SQLite schema setup
- [ ] Step 3: Team distribution algorithm
- [ ] Step 4: React Context API with auto-save
- [ ] Step 5: Setup page
- [ ] Step 6: Roll page with dice animation & sound
- [ ] Step 7: Results page with visualization options
- [ ] Step 8: React Router integration
- [ ] Step 9: Electron main process setup
- [ ] Step 10: electron-builder configuration
- [ ] Step 11: Testing & packaging

## Design Notes
- Modern UI with TailwindCSS
- Smooth animations and transitions
- Sound effects for dice roll (encouraging, celebratory)
- Dark/light mode ready
- Responsive design for desktop focus
- All data persisted to local SQLite database

## Notes
- No playoff phase implementation yet (rules unclear)
- No time scheduling for matches (simple unordered list)
- Export feature can be added later
