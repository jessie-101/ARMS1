# Attachment Record Management System (ARMS)

**ARMS (Attachment Record Management System)** is a web-based platform designed to manage and streamline the industrial attachment process for universities, students, academic supervisors and university administrators.

The system provides a centralized environment for managing student attachment applications, institutional approvals, supervisor assignments, daily activity records, assessments and attachment-related payments.

## Key Features

### 1. Multi-Institution Management
- Institution registration and onboarding.
- Platform Administrator approval of institutions.
- Institution-specific administration and student management.
- Institution-specific attachment assessment fees.

### 2. Student Management
- Student account registration and authentication.
- Student profiles and attachment information.
- Attachment application and status tracking.
- Daily attachment activity recording.
- Submission and review of attachment logbook entries.
- Uploading supporting images for daily activities.
- Viewing attachment progress and assessment information.

### 3. Supervisor Management
- Academic supervisor assignment to students.
- Access to assigned students and their attachment records.
- Review of submitted daily activities.
- Monitoring of student attachment progress.
- Student assessment and evaluation workflows.

### 4. Administration
ARMS provides two distinct administrative roles:

**Platform Administrator**
- Manage the overall platform.
- Review and approve institution registrations.
- Oversee participating institutions.
- Manage platform-level operations.

**University Administrator**
- Manage activities within their institution.
- Manage student and supervisor records.
- Assign academic supervisors to students.
- Monitor attachment activities and institutional progress.

### 5. Attachment Assessment Payments
- Institution-specific assessment fee configuration.
- M-Pesa payment initiation through Safaricom Daraja STK Push.
- Payment transaction records.
- Safaricom callback processing.
- Payment status tracking.

The payment integration supports Daraja sandbox testing. Live payment processing requires the appropriate production credentials and configuration.

## User Roles

| Role | Main Responsibilities |
|---|---|
| Student | Manage attachment information, submit daily activities and track progress. |
| Supervisor | Monitor assigned students, review logbooks and assess attachment progress. |
| University Administrator | Manage institution-level users, assignments and attachment activities. |
| Platform Administrator | Manage institutions and platform-wide administration. |

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Programming Language | JavaScript (ES6+) |
| Frontend Build Tool | Vite |
| Styling | CSS3, HTML5, Bootstrap |
| Backend | Python |
| Backend Framework | Django |
| API | Django REST Framework |
| Authentication | JWT (SimpleJWT) |
| Database | Django-configured database |
| Payments | Safaricom Daraja API |
| File Uploads | Django media storage |
| Version Control | Git and GitHub |

## Project Structure

```text
ARMS-Project/
│
├── backend/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── attachments/
│   │   ├── evaluations/
│   │   ├── logbooks/
│   │   ├── notifications/
│   │   ├── payments/
│   │   └── reports/
│   ├── config/
│   ├── manage.py
│   ├── requirements.txt
│   └── README.md
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── README.md
│
├── .gitignore
└── README.md
```

## Getting Started

Follow these instructions to set up ARMS locally.

### Prerequisites

Install the following:

- Python 3.10 or later.
- Node.js and npm.
- Git.
- A supported database configured for the backend.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ARMS-Project
```

### 2. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables in a local `.env` file. These include Django settings, database configuration and the required Daraja credentials for payment testing.

Apply database migrations:

```bash
python manage.py migrate
```

Start the development server:

```bash
python manage.py runserver
```

The backend will be available at:

```text
http://127.0.0.1:8000/
```

### 3. Set Up the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure `VITE_API_URL` in the frontend environment file if the backend API address differs from the application's configured default.

Start the frontend development server:

```bash
npm run dev
```

Vite will display the local frontend address in the terminal, normally:

```text
http://localhost:5173/
```

## M-Pesa Integration

ARMS integrates with Safaricom Daraja to support attachment assessment fee payments.

The payment workflow is:

1. A student initiates an assessment fee payment.
2. ARMS creates a payment transaction record.
3. The backend sends an STK Push request to Safaricom.
4. The student receives a payment prompt on their phone.
5. Safaricom sends the transaction result to the configured callback endpoint.
6. ARMS processes the callback and updates the payment record.

The callback endpoint is:

```text
/api/payments/mpesa/callback/
```

For local development, a publicly accessible HTTPS callback URL is required. A tunnelling service such as ngrok can be used for sandbox testing.

**Security:** Never commit Daraja consumer keys, passkeys, Django secret keys or other credentials to GitHub.

## API

The backend API uses the following base path:

```text
/api/
```

API access is controlled through the application's authentication and permission rules.

## Security and Configuration

- Store secret keys and credentials in environment variables.
- Keep `.env` files out of version control.
- Use appropriate authentication and role-based permissions.
- Configure production database and allowed hosts before deployment.
- Disable Django debug mode in production.
- Configure secure HTTPS access for the deployed application.
- Use production Daraja credentials only when authorized and ready for live transactions.

## Development and Deployment

ARMS is developed as a separate React frontend and Django REST Framework backend.

The two components can be hosted independently and connected through the configured API URL.

Production deployment requires the appropriate environment variables, database configuration, static and media file handling, and HTTPS settings.

## Project Purpose

ARMS aims to improve the management of industrial attachment activities by reducing dependence on paper-based records, improving communication between students and supervisors, and providing universities with a centralized way to monitor attachment processes.

---

**Attachment Record Management System (ARMS)**  
*Centralized management of university industrial attachment activities.*