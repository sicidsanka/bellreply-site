# Bellreply agent

An AI chat agent for business websites. It runs on Cloudflare Workers, answers with Gemini, and emails enquiries with Resend.

## Settings (Cloudflare: Settings > Variables and Secrets, type "Secret")

| Name | What it is |
|---|---|
| `GEMINI_API_KEY` | Key from Google AI Studio, on a project with billing turned on |
| `RESEND_API_KEY` | Key from resend.com |
| `NOTIFY_EMAIL` | Where enquiries go if a client has no address of its own |
| `NOTIFY_EMAIL_GARAGE` | Optional. One per client, named in the client's file. Needs a verified domain in Resend |
| `FROM_EMAIL` | Optional. Needs a domain verified in Resend |

Never put keys in this repository. `/api/status` shows whether the settings are in place, without showing them.

## Files

- `src/clients/garage.js`: what the agent knows. Copy it for each new client.
- `src/index.js`: the server and the agent's rules.
- `public/widget.js`: the chat box that goes on a client's website.
