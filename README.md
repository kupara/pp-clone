# Planning Poker Clone

A collaborative estimation tool for agile teams built with React, TypeScript, and Convex.

## Features

- **Room Management**: Create and join planning poker rooms
- **Story Management**: Add and manage user stories for estimation
- **Voting System**: Cast votes using Fibonacci sequence (1, 2, 3, 5, 8, 13, 21, 34, ?)
- **Real-time Updates**: Live updates using Convex's real-time capabilities
- **Authentication**: Sign in with your account for full access
- **Anonymous Access**: Join rooms anonymously to view stories and vote without an account

## Anonymous Room Access

Users can now join rooms anonymously if they have the room's share code:

1. **Get a Share Code**: Each room has a unique 8-character share code (e.g., "ABC12345")
2. **Join Anonymously**: Use the share code to join without signing in
3. **View Stories**: See all stories in the room
4. **Cast Votes**: Vote on stories using the Fibonacci voting system
5. **Participate**: Join discussions and see other participants

### How to Use Anonymous Access

1. Navigate to a room using its share code (e.g., `yoursite.com?room=ABC12345`)
2. Choose "Anonymous" mode in the join dialog
3. Enter a nickname to identify yourself
4. Start voting on stories!

### Anonymous vs. Authenticated Access

| Feature | Anonymous | Authenticated |
|---------|-----------|---------------|
| View Stories | ✅ | ✅ |
| Cast Votes | ✅ | ✅ |
| Create Stories | ❌ | ✅ |
| Moderate Room | ❌ | ✅ |
| Manage Participants | ❌ | ✅ |
| Persistent Identity | ❌ | ✅ |

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd planning_poker_clone
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
# Edit .env.local with your Convex configuration
```

4. Start the development server:
```bash
npm run dev
```

The app will open in your browser at `http://localhost:5173`.

## Development

### Project Structure

```
planning_poker_clone/
├── convex/           # Backend functions and schema
├── src/              # Frontend React components
├── components/        # Reusable UI components
└── ...
```

### Key Components

- **App.tsx**: Main application component
- **AnonymousRoom.tsx**: Anonymous user room interface
- **PlanningRoom.tsx**: Authenticated user room interface
- **JoinRoomModal.tsx**: Room joining dialog with anonymous option

### Convex Functions

- **rooms.ts**: Room management (create, join, anonymous access)
- **stories.ts**: Story management
- **votes.ts**: Voting system (authenticated and anonymous)
- **schema.ts**: Database schema with support for anonymous users

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
