# OriginCore Dialer — Project Guide

## 1. What this project is

OriginCore Dialer is a browser-based outbound calling app.

It has two main parts:

1. **Frontend**
   - Built with React + Vite.
   - Runs in the browser.
   - Shows the dialer UI.
   - Uses Twilio Voice SDK to make calls from the browser.

2. **Backend**
   - Built with Django + Django REST Framework.
   - Provides API endpoints to the frontend.
   - Creates Twilio Voice access tokens.
   - Stores leads and call history.
   - Receives Twilio webhooks for call status and recordings.

The important rule is:

> Calls are started from the browser, not from the backend.

The frontend calls Twilio directly using the Twilio Voice SDK.  
The backend only gives the frontend a secure Twilio token and responds to Twilio webhooks.

---

## 2. High-level architecture

```text
React Frontend
     |
     | GET /api/calls/voice-token/
     v
Django Backend
     |
     | returns Twilio Voice Access Token
     v
React Frontend
     |
     | device.connect({ To, LeadId })
     v
Twilio Voice SDK
     |
     | Twilio calls backend webhook
     v
Django Backend
     |
     | returns TwiML telling Twilio which phone number to dial
     v
Twilio connects browser call to real phone number
3. Current local URLs
Frontend
http://localhost:5173
Backend
http://127.0.0.1:8000
Django admin
http://127.0.0.1:8000/admin/
4. Environment files
There are two .env files.

4.1 Backend .env
Location:

twilioOC/.env
Purpose:

This file stores Django and Twilio secrets.

Example:

SECRET_KEY=dev-secret-key-change-later
DEBUG=True
API_KEY=dev-api-key-123

TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_KEY_SID=SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TWIML_APP_SID=APxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_CALLER_ID=+12345678900
TWILIO_CLIENT_IDENTITY=operator

CORS_ALLOWED_ORIGINS=http://localhost:5173
Important:

Never push this file to GitHub.
It contains private credentials.
It is ignored by .gitignore.
4.2 Frontend .env
Location:

twilioOC/frontend/.env
Purpose:

This tells the frontend where the backend is and what API key to use.

Example:

VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_API_KEY=dev-api-key-123
Important:

Vite frontend variables must start with VITE_.
The frontend API key must match the backend API_KEY.
5. Main project folders
twilioOC/
├── backend/
├── calls/
├── frontend/
├── manage.py
├── requirements.txt
├── .gitignore
└── PROJECT_GUIDE.md
6. Backend explanation
The backend is a Django project.

It handles:

API authentication using X-API-Key.
Leads database.
Calls database.
Twilio Voice token generation.
Twilio webhooks.
Django admin.
6.1 manage.py
Location:

manage.py
Purpose:

This is the Django command runner.

Common commands:

python manage.py runserver
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
6.2 backend/settings.py
Location:

backend/settings.py
Purpose:

Main Django settings file.

It configures:

Installed apps.
Database.
CORS.
Django REST Framework.
API key.
Twilio credentials.
Static files.
Allowed hosts.
Important settings:

INSTALLED_APPS
MIDDLEWARE
REST_FRAMEWORK
CORS_ALLOWED_ORIGINS
API_KEY
TWILIO_ACCOUNT_SID
TWILIO_API_KEY_SID
TWILIO_TWIML_APP_SID
If API authentication breaks, check:

API_KEY = os.getenv("API_KEY", "")
If frontend cannot call backend, check:

CORS_ALLOWED_ORIGINS
6.3 backend/urls.py
Location:

backend/urls.py
Purpose:

Connects backend URLs to API views.

Important routes:

/admin/
/api/calls/
/api/calls/{id}/
/api/calls/voice-token/
/api/calls/leads/
/api/calls/leads/upload-csv/
/api/calls/voice/outbound/
/api/calls/status/
/api/calls/recording-status/
6.4 backend/asgi.py
Location:

backend/asgi.py
Purpose:

ASGI entry point for Django.

Usually not touched unless deploying with ASGI servers.

6.5 backend/wsgi.py
Location:

backend/wsgi.py
Purpose:

WSGI entry point for Django.

PythonAnywhere uses this when deploying the backend.

7. Calls app explanation
The calls app contains most backend business logic.

calls/
├── admin.py
├── apps.py
├── migrations/
├── models.py
├── permissions.py
├── serializers.py
├── views.py
└── tests.py
7.1 calls/models.py
Location:

calls/models.py
Purpose:

Defines database tables.

Current models:

Lead
Stores customer/contact data.

Fields:

phone_number
name
company
notes
created_at
updated_at
Call
Stores call history and Twilio call data.

Fields:

lead
twilio_call_sid
parent_call_sid
to_number
from_number
status
started_at
ended_at
duration_seconds
recording_sid
recording_url
notes
created_at
updated_at
Call statuses:

queued
initiated
ringing
in_progress
completed
busy
failed
no_answer
canceled
7.2 calls/serializers.py
Location:

calls/serializers.py
Purpose:

Converts Django models into JSON for the frontend.

Serializers:

LeadSerializer
Used for lead list/create/update.

CallListSerializer
Used for call list endpoint:

GET /api/calls/
CallDetailSerializer
Used for call detail endpoint:

GET /api/calls/{id}/
PATCH /api/calls/{id}/
Only call notes are editable from frontend.

7.3 calls/views.py
Location:

calls/views.py
Purpose:

Contains backend API logic.

Main parts:

LeadViewSet
Handles:

GET /api/calls/leads/
POST /api/calls/leads/
POST /api/calls/leads/upload-csv/
CallViewSet
Handles:

GET /api/calls/
GET /api/calls/{id}/
PATCH /api/calls/{id}/
GET /api/calls/voice-token/
voice_token
Creates a Twilio Voice Access Token for the browser.

Frontend uses this token to create:

new Device(token)
outbound_voice_webhook
URL:

POST /api/calls/voice/outbound/
Called by Twilio, not by frontend.

Purpose:

Reads To and LeadId.
Validates phone number.
Finds or creates a lead.
Creates a call record.
Returns TwiML telling Twilio to dial the real phone number.
call_status_webhook
URL:

POST /api/calls/status/
Called by Twilio.

Purpose:

Updates call status:

ringing
in_progress
completed
busy
failed
no_answer
canceled
recording_status_webhook
URL:

POST /api/calls/recording-status/
Called by Twilio.

Purpose:

Stores recording SID and recording URL when available.

7.4 calls/permissions.py
Location:

calls/permissions.py
Purpose:

Protects API endpoints using the X-API-Key header.

Frontend sends:

X-API-Key: dev-api-key-123
Backend checks it against:

API_KEY=dev-api-key-123
Twilio webhook endpoints do not use this API key because Twilio calls them directly.

7.5 calls/admin.py
Location:

calls/admin.py
Purpose:

Shows Leads and Calls in Django admin.

Admin URL:

http://127.0.0.1:8000/admin/
You can view:

Leads
Calls
Call statuses
Recordings
Notes
7.6 calls/migrations/
Location:

calls/migrations/
Purpose:

Django database migration files.

Do not manually edit these unless you know what you are doing.

8. Frontend explanation
The frontend is a React app created with Vite.

frontend/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── public/
└── src/
8.1 frontend/package.json
Location:

frontend/package.json
Purpose:

Defines frontend dependencies and scripts.

Important dependencies:

@twilio/voice-sdk
libphonenumber-js
react
react-dom
vite
Common command:

npm run dev
8.2 frontend/src/main.jsx
Location:

frontend/src/main.jsx
Purpose:

React entry point.

It renders the main App component into the page.

8.3 frontend/src/App.jsx
Location:

frontend/src/App.jsx
Purpose:

Main frontend application.

It handles:

Dialer UI.
Theme toggle.
Phone number input.
Country flag detection.
Twilio Device setup.
Voice token fetching.
Calling.
Muting.
Hanging up.
Call timer.
Recent calls polling.
Important frontend logic:

Fetch Twilio token
const token = await refreshToken();
Create Twilio Device
const device = new Device(token, {
  logLevel: "info",
});
Register Device
await device.register();
Start call
const call = await deviceRef.current.connect({
  params: {
    To: to,
    ...(selectedLeadId ? { LeadId: selectedLeadId } : {}),
  },
});
Call events
Handled events:

ringing
accept
disconnect
cancel
error
mute
Device events
Handled events:

registered
unregistered
error
tokenWillExpire
Country flag detection
Uses:

libphonenumber-js
When user types a phone number with country code, frontend detects country and shows a flag.

Example:

+923001234567 → Pakistan flag
+15551234567 → United States flag
Theme toggle
The frontend supports:

dark theme
light theme
Theme is saved in browser local storage:

localStorage.setItem("theme", theme)
8.4 frontend/src/api.js
Location:

frontend/src/api.js
Purpose:

Central API helper for frontend.

It reads:

VITE_API_BASE_URL
VITE_API_KEY
It sends requests to backend with:

X-API-Key
Functions:

fetchVoiceToken()
fetchCalls()
fetchLeads()
createLead()
updateCallNotes()
If frontend shows this error:

Authentication credentials were not provided.
Check:

frontend/.env
Make sure it contains:

VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_API_KEY=dev-api-key-123
8.5 frontend/src/App.css
Location:

frontend/src/App.css
Purpose:

Main UI styling.

It controls:

Dark theme.
Light theme.
Dialer layout.
Sidebar.
Call history panel.
Main console.
Dial pad.
Buttons.
Animations.
Responsive layout.
This file does not control calling logic.

8.6 frontend/src/index.css
Location:

frontend/src/index.css
Purpose:

Global browser styles.

It sets:

Apple-style font stack.
Body reset.
Root sizing.
Input/button defaults.
Selection color.
9. API endpoints
9.1 Voice token
GET /api/calls/voice-token/
Requires:

X-API-Key
Returns:

{
  "token": "...",
  "identity": "operator",
  "ttl": 3600
}
Used by frontend to register Twilio Device.

9.2 Calls list
GET /api/calls/
Optional query params:

status
lead
ordering
Example:

GET /api/calls/?ordering=-created_at
9.3 Call detail
GET /api/calls/{id}/
9.4 Update call notes
PATCH /api/calls/{id}/
Request body:

{
  "notes": "Left voicemail"
}
9.5 Leads
GET /api/calls/leads/
POST /api/calls/leads/
Create lead body:

{
  "phone_number": "+15551234567",
  "name": "Jane Doe",
  "company": "Acme",
  "notes": ""
}
9.6 CSV upload
POST /api/calls/leads/upload-csv/
Multipart field:

file
Accepted columns:

name
company
phone
9.7 Twilio outbound webhook
POST /api/calls/voice/outbound/
Called by Twilio.

Frontend does not call this.

9.8 Twilio status webhook
POST /api/calls/status/
Called by Twilio.

9.9 Twilio recording webhook
POST /api/calls/recording-status/
Called by Twilio.

10. How outbound calling works
Step 1
Frontend loads.

Step 2
Frontend asks backend for Twilio token:

GET /api/calls/voice-token/
Step 3
Backend creates Twilio Voice Access Token.

Step 4
Frontend creates Twilio Device:

new Device(token)
Step 5
Frontend registers browser phone:

device.register()
Step 6
User enters phone number.

Example:

+15551234567
Step 7
User clicks call.

Frontend runs:

device.connect({
  params: {
    To: "+15551234567",
    LeadId: "42"
  }
})
Step 8
Twilio calls backend webhook:

/api/calls/voice/outbound/
Step 9
Backend returns TwiML:

<Dial>
  <Number>+15551234567</Number>
</Dial>
Step 10
Twilio bridges the browser call to the phone number.

Step 11
Twilio sends call status updates to backend.

Step 12
Frontend polls:

GET /api/calls/
and shows recent call history.

11. Important Twilio setup
Twilio needs these values:

TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_API_KEY_SID=SK...
TWILIO_API_KEY_SECRET=...
TWILIO_TWIML_APP_SID=AP...
TWILIO_CALLER_ID=+...
Important:

TWILIO_ACCOUNT_SID starts with AC.
TWILIO_API_KEY_SID starts with SK.
TWILIO_TWIML_APP_SID starts with AP.
TWILIO_CALLER_ID must be a valid Twilio number or verified caller ID.
All Twilio values must belong to the same Twilio account/project.
12. Twilio TwiML App setup
In Twilio Console:

Voice → Manage → TwiML Apps
Create or open TwiML App.

Set Voice Request URL:

https://your-pythonanywhere-domain.pythonanywhere.com/api/calls/voice/outbound/
Method:

POST
When deployed, Twilio must be able to reach this URL publicly.

Localhost will not work for real Twilio webhooks.

13. Why local backend cannot receive real Twilio calls
Twilio is a cloud service.

It cannot call:

http://127.0.0.1:8000
because that is only available on your computer.

For real calls, backend must be public.

Options:

Deploy backend to PythonAnywhere.
Use ngrok temporarily for local testing.
Production should use PythonAnywhere or another real server.

14. Deployment plan
Backend
Deploy Django backend to:

PythonAnywhere
PythonAnywhere backend URL example:

https://yourusername.pythonanywhere.com
Frontend
Deploy React frontend to:

Vercel
Vercel frontend URL example:

https://origincore-dialer.vercel.app
15. Production environment variables
Backend production .env
On PythonAnywhere:

SECRET_KEY=secure-production-secret
DEBUG=False
API_KEY=secure-shared-api-key

TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_API_KEY_SID=SK...
TWILIO_API_KEY_SECRET=...
TWILIO_TWIML_APP_SID=AP...
TWILIO_CALLER_ID=+...
TWILIO_CLIENT_IDENTITY=operator

CORS_ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
Frontend production env on Vercel
VITE_API_BASE_URL=https://yourusername.pythonanywhere.com
VITE_API_KEY=secure-shared-api-key
16. If a developer wants to remove the current backend
There are two possible meanings.

Option A — Remove Django backend completely and use another backend
If replacing Django with another backend, the new backend must provide the same API contract.

The frontend expects these endpoints:

GET /api/calls/voice-token/
GET /api/calls/
GET /api/calls/{id}/
PATCH /api/calls/{id}/
GET /api/calls/leads/
POST /api/calls/leads/
POST /api/calls/leads/upload-csv/
POST /api/calls/voice/outbound/
POST /api/calls/status/
POST /api/calls/recording-status/
The frontend also expects this header:

X-API-Key
The new backend must return the same JSON shapes.

If the new backend does that, the frontend can stay almost unchanged.

Only update:

frontend/.env
or Vercel environment variables:

VITE_API_BASE_URL=https://new-backend-url.com
VITE_API_KEY=new-api-key
Option B — Remove backend from this repository but keep using a remote backend
If backend already exists somewhere else, remove these files/folders from this repo:

backend/
calls/
manage.py
requirements.txt
Also remove backend-specific files if present:

db.sqlite3
staticfiles/
Keep:

frontend/
Then update frontend env:

VITE_API_BASE_URL=https://existing-backend-url.com
VITE_API_KEY=existing-api-key
The frontend will keep working if the remote backend follows the same API contract.

Option C — Remove backend functionality from frontend
If you do not want the frontend to use backend APIs at all, you must rewrite:

frontend/src/api.js
frontend/src/App.jsx
But this is not recommended because Twilio Access Tokens should not be generated in the browser.

Never put Twilio secrets directly in frontend code.

Bad idea:

const TWILIO_AUTH_TOKEN = "secret";
Frontend code is visible to users, so secrets would be exposed.

17. Files to delete if backend is removed
If fully removing Django backend from the repo:

backend/
calls/
manage.py
requirements.txt
Also make sure .gitignore still includes:

.env
.venv/
db.sqlite3
Do not delete:

frontend/src/api.js
unless the new backend API is different.

18. Files to edit if backend is replaced
Usually only edit:

frontend/.env
or Vercel env vars:

VITE_API_BASE_URL=https://new-backend-url.com
VITE_API_KEY=new-api-key
If endpoint paths change, edit:

frontend/src/api.js
If response formats change, edit:

frontend/src/App.jsx
19. Common errors
Error: Authentication credentials were not provided
Meaning:

Frontend did not send correct API key.

Fix:

Check frontend/.env:

VITE_API_KEY=dev-api-key-123
Check backend .env:

API_KEY=dev-api-key-123
Restart frontend after changing .env.

Error: Twilio credentials are not configured
Meaning:

Backend does not have required Twilio env vars.

Fix backend .env:

TWILIO_ACCOUNT_SID=AC...
TWILIO_API_KEY_SID=SK...
TWILIO_API_KEY_SECRET=...
TWILIO_TWIML_APP_SID=AP...
Restart Django.

Error: Twilio MalformedRequestError 31100
Possible causes:

Wrong TwiML App SID.
Twilio API key from different account.
Account SID does not match Twilio API key.
TwiML App does not belong to same Twilio account.
Voice grant issue.
Check:

AC, SK, AP all belong to the same Twilio account.
Call button disabled
Meaning:

Twilio Device is not registered.

Check:

Backend running.
Frontend .env correct.
Twilio token endpoint works.
Browser console for Twilio errors.
Microphone permission allowed.
Twilio webhook not called
Meaning:

Twilio cannot reach backend.

Fix:

Use public backend URL, not localhost.

Set TwiML App Voice Request URL to:

https://yourusername.pythonanywhere.com/api/calls/voice/outbound/
20. Development commands
Start backend
From project root:

python manage.py runserver
Start frontend
From frontend folder:

npm run dev
Make migrations
python manage.py makemigrations
python manage.py migrate
Create admin user
python manage.py createsuperuser
Install frontend dependencies
cd frontend
npm install
Install backend dependencies
pip install -r requirements.txt
21. GitHub notes
Do not commit:

.env
.venv/
node_modules/
db.sqlite3
frontend/dist/
These are ignored in .gitignore.

Before pushing, check:

git status
22. Current status of the project
Completed:

React frontend.
Professional dialer UI.
Dark/light theme toggle.
Country flag detection.
Twilio Voice SDK integration.
Django backend.
API key authentication.
Leads API.
Calls API.
Twilio token endpoint.
Twilio webhooks.
Django admin.
Still needed for production:

Deploy backend to PythonAnywhere.
Deploy frontend to Vercel.
Add production env vars.
Set Twilio TwiML App URL to PythonAnywhere backend.
Test real outbound call.