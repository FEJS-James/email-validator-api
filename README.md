# Email Validator API

Fast, accurate email validation API. Checks format, MX records, disposable domains, typos, and more.

## Endpoints

### `GET /validate/:email`
Validate a single email address.

### `POST /validate`
Body: `{ "email": "user@example.com" }`

### `POST /validate/bulk`
Body: `{ "emails": ["email1@test.com", "email2@test.com"] }`
Max 100 emails per request.

### `GET /health`
Health check endpoint.

## Response
```json
{
  "email": "test@gmail.com",
  "valid": true,
  "score": 100,
  "verdict": "valid",
  "checks": {
    "format": { "valid": true },
    "domain": { "exists": true },
    "mx": { "hasMX": true, "records": [...] },
    "disposable": false,
    "role": false,
    "freeProvider": true
  }
}
```

## Score
- 70-100: Valid
- 40-69: Risky
- 0-39: Invalid
