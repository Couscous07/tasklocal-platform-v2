# TaskLocal Backend

Backend API for TaskLocal - A home services platform connecting clients with service providers.

## Features

- **User Authentication** - JWT-based auth with role management (client/prestataire/admin)
- **Project Management** - Create, assign, and track home service projects
- **Real-time Chat** - Socket.io powered messaging between clients and prestataires
- **Stripe Payments** - Secure payment processing with deposits and payouts
- **User Profiles** - Rich profiles with ratings, portfolios, and certifications
- **File Uploads** - Photo uploads for projects and portfolios

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.io** - Real-time communication
- **Stripe** - Payment processing
- **JWT** - Authentication
- **bcrypt** - Password hashing

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB
- Stripe account

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. Update the environment variables in `.env`

5. Start MongoDB

6. Run the server:
   ```bash
   npm run dev  # Development mode with nodemon
   # or
   npm start    # Production mode
   ```

The server will start on port 5000 (or the port specified in your `.env` file).

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user info
- `POST /api/auth/forgot-password` - Request password reset

### Projects
- `GET /api/projects` - Get all projects (with filters)
- `POST /api/projects` - Create new project
- `GET /api/projects/my` - Get user's projects
- `GET /api/projects/:id` - Get project details
- `POST /api/projects/:id/apply` - Apply for project
- `POST /api/projects/:id/assign` - Assign project to prestataire

### Chat
- `GET /api/chat/:projectId` - Get chat messages
- `POST /api/chat/:projectId` - Send message
- `GET /api/chat/conversations` - Get user's conversations

### Payments
- `POST /api/payments/create-payment-intent` - Create payment intent
- `POST /api/payments/deposit` - Create deposit payment
- `POST /api/payments/payout` - Process payout to prestataire
- `POST /api/payments/refund` - Process refund

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/:id` - Get public user profile
- `POST /api/users/favorites/:id` - Add/remove favorite
- `GET /api/users/favorites/list` - Get favorites list
- `POST /api/users/rate` - Rate a user

## Socket.io Events

### Client Events
- `join_chat` - Join a project chat room
- `send_message` - Send a message
- `typing` - Indicate typing status

### Server Events
- `new_message` - New message received
- `user_typing` - User typing status

## Database Models

- **User** - Users (clients, prestataires, admins)
- **Project** - Service projects
- **Message** - Chat messages

## Security Features

- Password hashing with bcrypt
- JWT authentication
- Rate limiting
- Input validation
- CORS protection
- Helmet security headers

## Deployment

1. Set `NODE_ENV=production` in your environment
2. Use a process manager like PM2
3. Set up MongoDB replica set for production
4. Configure Stripe webhooks
5. Use HTTPS in production

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License