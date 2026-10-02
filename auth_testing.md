# Authentication Testing Playbook

## Step 1: Session Lifecycle Test
1. Call `POST /api/auth/register` with test email & password.
2. Confirm `access_token` cookie is set and user object is returned with `unlocked: false`.
3. Unlock a workspace via payment verification.
4. Verify user doc in MongoDB now has `unlocked: true` and linked `workspace_id`.
5. Call `POST /api/auth/logout`.
6. Call `POST /api/auth/login` from a new session and confirm `unlocked: true` and workspace progress are restored across logins.

## Step 2: Verification commands
```bash
curl -s -X POST http://localhost:8001/api/auth/register -H "Content-Type: application/json" -d '{"email":"founder@test.com","password":"founder1234"}'
curl -s http://localhost:8001/api/auth/me
```
