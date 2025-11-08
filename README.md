# HandShake - Bumble-Style Recruitment Platform

A modern, Tinder/Bumble-inspired recruitment platform that connects students with recruiters through an engaging swipe-based interface.

## 🚀 Features

### For Students
- **Profile Creation**: Upload resume, add skills, education details
- **Smart Matching**: Get discovered by recruiters based on your profile
- **Real-time Chat**: Connect with interested recruiters
- **Analytics**: Track your profile performance and visibility

### For Recruiters
- **Discovery Interface**: Swipe through student profiles like Tinder
- **Advanced Filtering**: Filter by skills, university, major, location
- **AI-Powered Matching**: Smart candidate recommendations
- **Analytics Dashboard**: Track recruitment performance and insights
- **Chat System**: Communicate with matched candidates

## 🎨 Design Features

- **Bumble-Inspired UI**: Pink/yellow gradient theme
- **Swipe Cards**: Tinder-style interface for candidate discovery
- **Responsive Design**: Works on desktop and mobile
- **Smooth Animations**: Framer Motion powered interactions
- **Modern Typography**: Clean, friendly fonts

## 🛠 Tech Stack

### Backend
- **Node.js/Express**: RESTful API server
- **PostgreSQL**: SQL database with raw queries
- **JWT Authentication**: Secure user sessions
- **Multer**: File upload handling
- **PDF/DOC Parsing**: Resume content extraction

### Frontend
- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe development
- **React Router**: Client-side routing
- **Axios**: HTTP client
- **Lucide React**: Beautiful icons
- **CSS-in-JS**: Styled components

## 📁 Project Structure

```
handshake/
├── server/                 # Backend API
│   ├── database/          # SQL schema and connection
│   ├── routes/           # API endpoints
│   └── index.js          # Server entry point
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── contexts/     # React contexts
│   │   ├── pages/        # Page components
│   │   └── App.tsx       # Main app component
│   └── public/           # Static assets
└── package.json          # Dependencies
```

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd handshake
```

2. **Install dependencies**
```bash
npm run install-all
```

3. **Set up the database**
```bash
# Create PostgreSQL database
createdb handshake

# Run the schema
psql handshake < server/database/schema.sql
```

4. **Configure environment**
```bash
# Copy environment template
cp env.example .env

# Edit .env with your database credentials
DB_HOST=localhost
DB_PORT=5432
DB_NAME=handshake
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
```

5. **Start the development servers**
```bash
# Start both frontend and backend
npm run dev

# Or start individually
npm run server    # Backend on port 5000
npm run client    # Frontend on port 3000
```

## 📱 Usage

### For Students
1. **Register** as a student
2. **Complete Profile** with education, skills, bio
3. **Upload Resume** (PDF/DOC/DOCX)
4. **Get Discovered** by recruiters
5. **Chat** with mutual matches

### For Recruiters
1. **Register** as a recruiter
2. **Set Filters** for candidate preferences
3. **Swipe** through student profiles
4. **Match** with interested candidates
5. **Chat** and hire talent

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Users
- `GET /api/users/students` - Get students with filters
- `GET /api/users/students/:id` - Get student profile
- `PUT /api/users/profile` - Update user profile

### Matches
- `POST /api/matches/swipe` - Swipe on candidate
- `GET /api/matches/recruiter/:id` - Get recruiter matches
- `GET /api/matches/student/:id` - Get student matches
- `GET /api/matches/mutual/:id` - Get mutual matches

### Messages
- `GET /api/messages/match/:id` - Get chat messages
- `POST /api/messages/send` - Send message
- `PUT /api/messages/read/:id` - Mark as read

### Resumes
- `POST /api/resumes/upload` - Upload resume
- `GET /api/resumes/user/:id` - Get user resume
- `PUT /api/resumes/skills/:id` - Update skills

### Analytics
- `GET /api/analytics/recruiter/:id` - Recruiter analytics
- `GET /api/analytics/student/:id` - Student analytics
- `POST /api/analytics/record` - Record analytics event

## 🎯 Key Features Implemented

✅ **Complete Authentication System**
✅ **Bumble-Style UI/UX Design**
✅ **Swipe Cards Interface**
✅ **Advanced Filtering System**
✅ **Real-time Chat System**
✅ **Resume Upload & Parsing**
✅ **Analytics Dashboard**
✅ **SQL Database Schema**
✅ **Responsive Mobile Design**

## 🚧 Future Enhancements

- [ ] **AI-Powered Matching Algorithm**
- [ ] **Video Profile Support**
- [ ] **Push Notifications**
- [ ] **Advanced Analytics**
- [ ] **Gamification Features**
- [ ] **Mobile App (React Native)**

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🎉 Demo

Visit the live demo at: [Your Demo URL]

---

**HandShake** - Connecting talent with opportunity, one swipe at a time! 💼✨
