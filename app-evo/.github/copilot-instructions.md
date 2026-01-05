# TournamentEvo - Blazor Tournament Management System

## Project Overview
A .NET 10 Blazor Server application for managing volleyball and football tournaments.

## Technology Stack
- .NET 10 Blazor Server
- Entity Framework Core with SQLite
- MudBlazor for UI components and styling

## Key Features
- Team management (CRUD operations)
- Player roster management
- Tournament creation with bracket/swiss formats
- Match scheduling and result tracking
- Support for volleyball and football sports

## Project Structure
```
TournamentEvo/
├── Data/
│   ├── TournamentDbContext.cs
│   └── Migrations/
├── Models/
│   ├── Sport.cs
│   ├── Team.cs
│   ├── Player.cs
│   ├── Tournament.cs
│   └── Match.cs
├── Services/
│   ├── TeamService.cs
│   ├── TournamentService.cs
│   └── MatchService.cs
├── Components/
│   ├── Layout/
│   └── Pages/
└── wwwroot/
```

## Development Commands
- `dotnet run` - Run the application
- `dotnet build` - Build the project
- `dotnet ef migrations add <name>` - Add migration
- `dotnet ef database update` - Apply migrations
