# Action Item Management Application

A full-stack action item management application with offline support, built with React Native (Expo) for mobile and Express.js for the backend.

## 🎯 Features

- **CRUD Operations**: Create, read, update, and delete action items
- **Action Types**: Support for reminders, emails, calendar invites, and general tasks
- **Priority Management**: Low, medium, and high priority levels
- **Status Tracking**: Pending and completed states
- **Offline Support**: Works offline with automatic sync when online
- **Filtering & Sorting**: Filter by status, priority, type, and due date
- **Platform Agnostic**: Backend APIs designed for both web and mobile
- **External Integrations**: Email, calendar, and push notification support (stubs included)

## 📁 Project Structure

```
apogee/
├── shared/              # Shared TypeScript types and utilities
│   ├── types.ts        # Core data models and DTOs
│   ├── utils.ts        # Utility functions for filtering and sorting
│   └── index.ts        # Exports
├── backend/            # Express.js REST API
│   ├── src/
│   │   ├── server.ts              # Main server file
│   │   ├── routes/
│   │   │   └── actionItems.ts     # API routes
│   │   ├── store/
│   │   │   └── actionItemStore.ts # In-memory data store
│   │   ├── services/
│   │   │   └── integrationService.ts # External integrations
│   │   └── middleware/
│   │       └── errorHandler.ts    # Error handling
│   └── package.json
└── mobile/             # Expo React Native app
    ├── src/
    │   ├── screens/
    │   │   └── HomeScreen.tsx     # Main screen
    │   ├── components/
    │   │   ├── ActionItemCard.tsx # Item card component
    │   │   └── CreateActionItemForm.tsx # Create form
    │   ├── services/
    │   │   ├── apiClient.ts       # HTTP client
    │   │   ├── storageService.ts  # AsyncStorage wrapper
    │   │   └── syncService.ts     # Sync logic
    │   └── context/
    │       └── ActionItemsContext.tsx # Global state
    ├── App.tsx
    └── package.json
```

## 🏗️ Architecture

### Data Model

Each action item contains:
- **id**: Unique identifier
- **title**: Action item title (required)
- **description**: Optional description
- **type**: reminder | email | calendar | task
- **dueDate**: ISO 8601 date string
- **priority**: low | medium | high
- **status**: pending | completed
- **createdAt/updatedAt**: Timestamps
- **metadata**: Type-specific data (email recipient, calendar location, etc.)
- **syncStatus**: Tracks offline sync state

### Backend Architecture

**Layered Design:**
1. **Routes Layer**: HTTP endpoints and request validation
2. **Service Layer**: Business logic and external integrations
3. **Store Layer**: Data persistence (in-memory, easily replaceable with DB)
4. **Middleware**: Error handling, logging, CORS

**Key Design Decisions:**
- In-memory store for simplicity (production: use PostgreSQL/MongoDB)
- Queue-based integration service for reliability
- Conflict resolution using last-write-wins
- Background cron jobs for notifications and queue processing

### Mobile Architecture

**Separation of Concerns:**
1. **UI Layer**: React components and screens
2. **Context Layer**: Global state management
3. **Service Layer**: API client, storage, and sync logic
4. **Shared Layer**: Type-safe models shared with backend

**Offline Support:**
- AsyncStorage for local data persistence
- Sync queue for pending operations
- Automatic sync on network reconnection
- Conflict resolution favoring server data

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (Mac) or Android Emulator
- Expo Go app on your phone (optional)

### Installation

1. **Install dependencies:**

```bash
cd /Users/tarak/Documents/apogee

# Install root dependencies
npm install

# Install shared module dependencies
cd shared && npm install && cd ..

# Install backend dependencies
cd backend && npm install && cd ..

# Install mobile dependencies
cd mobile && npm install && cd ..
```

2. **Set up environment variables:**

```bash
cd backend
cp .env.example .env
# Edit .env if needed
```

### Running the Application

#### Start the Backend API

```bash
cd backend
npm run dev
```

The API will start on `http://localhost:3000`

**Available Endpoints:**
- `GET /health` - Health check
- `GET /api/action-items` - Get all items (with filters)
- `GET /api/action-items/:id` - Get single item
- `POST /api/action-items` - Create item
- `PUT /api/action-items/:id` - Update item
- `DELETE /api/action-items/:id` - Delete item
- `POST /api/action-items/:id/complete` - Mark as completed
- `POST /api/action-items/sync` - Sync offline changes

#### Start the Mobile App

```bash
cd mobile
npm start
```

**Options:**
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app

**Configure API URL:**

For real devices, update the API URL in [mobile/src/services/apiClient.ts](mobile/src/services/apiClient.ts):

```typescript
// Use your computer's local IP address
const API_URL = 'http://192.168.1.X:3000/api';
```

## 📱 Using the App

### Create an Action Item

1. Tap the **+** button
2. Fill in the title (required)
3. Select type: Task, Reminder, Email, or Calendar
4. Choose priority level
5. Set due date
6. Add type-specific details (email recipient, calendar location, etc.)
7. Tap **Create**

### Manage Action Items

- **Complete**: Tap the checkmark icon
- **Delete**: Tap the trash icon
- **Filter**: Use quick filters at the top (All, Pending, Done, High Priority)
- **Refresh**: Pull down to refresh or tap the sync button

### Offline Mode

- Create, update, and delete items while offline
- Changes are queued locally
- Sync icon appears on modified items
- Automatic sync when back online
- Pull down to manually trigger sync

## 🔧 Configuration

### Backend Configuration

Edit [backend/.env](backend/.env):

```env
PORT=3000
NODE_ENV=development

# Optional: Email configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### Mobile Configuration

Edit [mobile/app.json](mobile/app.json) to customize:
- App name and slug
- Bundle identifiers
- Icons and splash screens
- Notification settings

## 🎨 Customization

### Adding New Action Types

1. Update type definition in [shared/types.ts](shared/types.ts):
```typescript
export type ActionItemType = 'reminder' | 'email' | 'calendar' | 'task' | 'custom';
```

2. Add metadata interface:
```typescript
export interface CustomMetadata {
  // Your custom fields
}
```

3. Implement integration in [backend/src/services/integrationService.ts](backend/src/services/integrationService.ts)

4. Update mobile UI in [mobile/src/components/CreateActionItemForm.tsx](mobile/src/components/CreateActionItemForm.tsx)

### Replacing In-Memory Store with Database

Replace [backend/src/store/actionItemStore.ts](backend/src/store/actionItemStore.ts) with your database implementation:

```typescript
// Example with PostgreSQL
import { Pool } from 'pg';

class ActionItemStore {
  private pool: Pool;
  
  async findAll() {
    const result = await this.pool.query('SELECT * FROM action_items');
    return result.rows;
  }
  
  // ... other methods
}
```

## 🧪 Testing

### API Testing with curl

```bash
# Health check
curl http://localhost:3000/health

# Get all items
curl http://localhost:3000/api/action-items

# Create item
curl -X POST http://localhost:3000/api/action-items \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Item",
    "type": "task",
    "priority": "medium",
    "dueDate": "2026-02-05T10:00:00Z"
  }'

# Complete item
curl -X POST http://localhost:3000/api/action-items/{id}/complete
```

## 📦 Deployment

### Backend Deployment

**Heroku:**
```bash
cd backend
heroku create your-app-name
git push heroku main
```

**Docker:**
```bash
cd backend
docker build -t action-item-api .
docker run -p 3000:3000 action-item-api
```

### Mobile Deployment

**Build for App Stores:**
```bash
cd mobile

# iOS
eas build --platform ios

# Android
eas build --platform android
```

## 🔐 Security Considerations

For production deployment:

1. **Add authentication**: Implement JWT or OAuth
2. **API rate limiting**: Prevent abuse
3. **Input validation**: Use libraries like Joi or Zod
4. **HTTPS only**: Force secure connections
5. **Environment variables**: Never commit secrets
6. **Database security**: Use prepared statements

## 🐛 Troubleshooting

### "Cannot connect to API"
- Ensure backend is running on port 3000
- Update API URL for real devices (use local IP, not localhost)
- Check firewall settings

### "Metro bundler error"
```bash
cd mobile
rm -rf node_modules
npm install
npx expo start -c
```

### "Sync not working"
- Check network connection
- Verify API URL is correct
- Check backend logs for errors

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - feel free to use this project for learning or commercial purposes.

## 🙏 Acknowledgments

- Built with [Expo](https://expo.dev/)
- Backend powered by [Express.js](https://expressjs.com/)
- Icons from [Ionicons](https://ionic.io/ionicons)

---

**Need Help?** Open an issue or reach out to the development team.

Happy task managing! 🎉
