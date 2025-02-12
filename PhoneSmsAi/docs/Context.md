# AI-Powered Lead Management SMS/Calling App

## Overview

This application automates client engagement via SMS and calls using AI-powered chatbots. Employees in industries such as auto detailing can utilize the system to maintain customer relationships by automatically reaching out to clients, following up on services, and booking new appointments.

## Tech Stack

| Component        | Technology                                          |
| ---------------- | --------------------------------------------------- |
| Frontend         | React Native with TypeScript, Expo, and Expo Router |
| Backend/Database | Supabase                                            |
| UI Framework     | React Native Paper                                  |
| AI Processing    | DeepSeek R1                                         |
| Telephony        | Twilio API (SMS and voice calls)                    |
| Hosting          | AWS/GCP/Azure                                       |

## Core Features

### 1. User Registration and Authentication

- Users sign up using email and password
- JWT token-based authentication

### 2. Company Management (Post-Login Hub)

- Company overview dashboard showing:
  - Active client count
  - Message statistics (sent/received last 7 days)
  - Active generator count
  - Quick action buttons for key features
- Add company button in top-right corner
- Company selection via dropdown when inside a company
- Company card displays:
  - Company name and logo
  - Key performance metrics
  - Quick access buttons to features
- Company switching without losing context

### 3. Company Dashboard (Company-Specific Interface)

#### Navigation Structure

- Top-level tabs:
  - Dashboard (main overview)
  - Clients (management)
  - Messages (communication)
    - Compose new message
    - Message history
    - Template management
  - Generators (AI setup)
  - Company (settings)
- Company selector dropdown in header
- Global bottom tabs:
  - Home (companies list)
  - Activity (global notifications)
  - Account (user settings)

### 4. AI Generator System

Each AI Generator functions as an independent application that manages:

- Client contact scheduling
- Rebooking interest assessment
- Follow-up communication
- AI chatbot interactions using local models:
  - DeepSeek R1 for complex interactions
  - GPT4All Falcon for basic follow-ups
- Human escalation protocols
- Continuous operation via Vercel hosting
- Smart timing system for optimal contact
- Dynamic message generation:
  - Context-aware follow-ups
  - Service reminders based on last visit
  - Personalized engagement messages
- Generator control panel:
  - Start/Stop functionality
  - Performance monitoring
  - Message approval workflow

### 5. Twilio Integration

#### Outbound Communication

- AI-driven SMS and call initiation
- Dynamic script generation
- Scheduled follow-ups

#### Inbound Communication

- AI chatbot response processing
- Message and call transcript storage
- Client interaction history

### 6. AI Chatbot Capabilities

- **Conversational Memory**: Maintains context across interactions
- **Personalization**: Adapts to client preferences
- **Intent Analysis**: Identifies booking opportunities
- **Escalation Logic**: Routes complex queries to staff

### 7. Quick-Add Generator Interface

Required fields:

- Client Name
- Contact Information
- Communication Preference (SMS/Call)
- Last Interaction Date
- Service Interest

### 8. Notification System

- Dashboard alerts
- Push notifications
- Daily email summaries

### 9. Analytics and Reporting

#### Data Tracking

- SMS/call logs
- Engagement metrics
- Conversion rates

#### Insights

- Client response patterns
- AI performance metrics
- ROI analysis

### 10. Administrative Features

- Generator priority management
- AI response configuration
- Performance reporting
- User access control

## Roadmap

### Planned Enhancements

1. **Multi-language Support**

   - Multiple language AI interactions
   - Regional customization

2. **CRM Integration**

   - Third-party CRM sync
   - Data import/export capabilities

3. **Voice AI Improvements**

   - Natural language processing
   - Voice personality customization

4. **ML Optimization**
   - Response accuracy refinement
   - Behavioral pattern learning

## Development Roadmap

### Phase 1: Project Setup and Authentication (1-2 weeks)

1. **Initial Setup**

   - Initialize Expo project with TypeScript
   - Set up ESLint and Prettier
   - Configure React Native Paper
   - Implement basic folder structure

2. **Supabase Integration**

   - Set up Supabase project
   - Create initial database tables (users, companies)
   - Configure authentication policies

3. **Authentication Screens**
   - Implement login screen
   - Create registration flow
   - Add password recovery
   - Set up protected routes

### Phase 2: Core Dashboard (2-3 weeks)

1. **Dashboard Layout**

   - Create main navigation structure
   - Implement bottom tab navigation
   - Design dashboard header
   - Add quick action buttons

2. **Client Management**

   - Build client list view
   - Create client add/edit forms
   - Implement client search and filtering
   - Add client detail view

3. **Basic Settings**
   - Create company profile settings
   - Add user profile management
   - Implement notification preferences

### Phase 3: AI Generator System (3-4 weeks)

1. **Generator Framework**

   - Create AI generator database tables
   - Build generator creation interface
   - Implement generator list view
   - Add generator settings management

2. **Twilio Integration**

   - Set up Twilio account and API
   - Implement SMS sending functionality
   - Add incoming message webhook
   - Create message logging system

3. **AI Integration**
   - Set up DeepSeek R1 API
   - Create conversation management system
   - Implement message processing logic
   - Add response generation

### Phase 4: Communication Features (2-3 weeks)

1. **Messaging System**

   - Build message composition interface
   - Implement message templates
   - Add message scheduling
   - Create message history view

2. **Call System**
   - Implement call initiation
   - Add call recording and transcription
   - Create call history tracking
   - Build call analytics

### Phase 5: Advanced Features (3-4 weeks)

1. **Analytics Dashboard**

   - Create analytics data collection
   - Build performance metrics
   - Implement data visualization
   - Add export functionality

2. **Automation Rules**
   - Build rule creation interface
   - Implement trigger system
   - Add condition builders
   - Create action executors

### Phase 6: Testing and Polish (2-3 weeks)

1. **Testing**

   - Write unit tests
   - Perform integration testing
   - Conduct user acceptance testing
   - Load testing for scalability

2. **Optimization**
   - Performance optimization
   - Code cleanup
   - Security audit
   - Documentation updates

### Phase 7: Deployment (1-2 weeks)

1. **Production Setup**

   - Configure production environment
   - Set up monitoring
   - Implement logging
   - Create backup systems

2. **Launch**
   - Final testing
   - App store submission
   - Production deployment
   - User onboarding

### Current Focus

We are currently in Phase 1, focusing on:

- [ ] Project initialization
- [ ] Basic folder structure
- [ ] Supabase setup
- [ ] Authentication system

Next immediate tasks:

1. Initialize Expo project
2. Set up Supabase connection
3. Create authentication screens
4. Implement protected routing

## Summary

This application revolutionizes customer engagement by automating follow-ups while maintaining personalized interactions. The combination of AI-powered communication and Twilio's robust API creates a scalable solution for businesses to enhance client relationships and drive revenue growth.

---

_For technical implementation details, please refer to the API documentation and deployment guides._

## Database Schema

### Tables

#### users

| Column        | Type      | Description              |
| ------------- | --------- | ------------------------ |
| id            | uuid      | Primary key              |
| email         | varchar   | Unique email address     |
| password_hash | varchar   | Encrypted password       |
| full_name     | varchar   | User's full name         |
| company_id    | uuid      | Foreign key to companies |
| created_at    | timestamp | Account creation date    |
| last_login    | timestamp | Last login timestamp     |

#### companies

| Column            | Type      | Description           |
| ----------------- | --------- | --------------------- |
| id                | uuid      | Primary key           |
| name              | varchar   | Company name          |
| subscription_tier | varchar   | Subscription level    |
| settings          | jsonb     | Company-wide settings |
| created_at        | timestamp | Creation timestamp    |

#### clients

| Column            | Type      | Description              |
| ----------------- | --------- | ------------------------ |
| id                | uuid      | Primary key              |
| company_id        | uuid      | Foreign key to companies |
| name              | varchar   | Client's name            |
| phone             | varchar   | Contact phone number     |
| email             | varchar   | Contact email            |
| preferred_contact | varchar   | 'sms' or 'call'          |
| last_interaction  | timestamp | Last contact date        |
| status            | varchar   | Active/Inactive status   |
| metadata          | jsonb     | Additional client data   |

#### ai_generators

| Column     | Type      | Description              |
| ---------- | --------- | ------------------------ |
| id         | uuid      | Primary key              |
| company_id | uuid      | Foreign key to companies |
| client_id  | uuid      | Foreign key to clients   |
| type       | varchar   | Generator type           |
| priority   | integer   | Processing priority      |
| status     | varchar   | Current status           |
| settings   | jsonb     | Generator configuration  |
| next_run   | timestamp | Next scheduled run       |

#### interactions

| Column       | Type      | Description                  |
| ------------ | --------- | ---------------------------- |
| id           | uuid      | Primary key                  |
| generator_id | uuid      | Foreign key to ai_generators |
| client_id    | uuid      | Foreign key to clients       |
| type         | varchar   | SMS/Call type                |
| direction    | varchar   | Inbound/Outbound             |
| content      | text      | Message content/transcript   |
| status       | varchar   | Delivery status              |
| created_at   | timestamp | Interaction timestamp        |

#### chat_history

| Column         | Type      | Description                 |
| -------------- | --------- | --------------------------- |
| id             | uuid      | Primary key                 |
| interaction_id | uuid      | Foreign key to interactions |
| role           | varchar   | AI/Human/Client             |
| content        | text      | Message content             |
| created_at     | timestamp | Message timestamp           |

### Relationships

- users -> companies (Many-to-One)
- clients -> companies (Many-to-One)
- ai_generators -> companies (Many-to-One)
- ai_generators -> clients (Many-to-One)
- interactions -> ai_generators (Many-to-One)
- interactions -> clients (Many-to-One)
- chat_history -> interactions (Many-to-One)

## Project Structure
