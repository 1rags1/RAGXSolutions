# Business phone: call forwarding and missed-call text-back

The Twilio number rings your cell. If you don't pick up, the caller can leave a voicemail, you get an email,
and (once texting is approved) the caller gets one text back. Code: `netlify/functions/voice.js`,
`voice-status.js`, `voicemail.js`, `sms.js`, helpers in `lib/twilio.js`. Tests: `npm test`.

## 1. Netlify environment variables

Site settings → Environment variables. Never put these in the repo or in chat.

| Variable | Value | Notes |
| --- | --- | --- |
| `TWILIO_ACCOUNT_SID` | From the Twilio console home page | |
| `TWILIO_AUTH_TOKEN` | From the Twilio console home page | Also used to verify that webhooks really come from Twilio |
| `TWILIO_NUMBER` | The business number, `+1XXXXXXXXXX` | |
| `FORWARD_TO` | Your cell, `+1XXXXXXXXXX` | Calls ring here; texts are forwarded here |
| `PUBLIC_BASE_URL` | `https://ragxsolutions.com` | Must match the domain in the Twilio webhook URLs |
| `SMS_ENABLED` | `false` until A2P is approved, then `true` | Gates every outbound text |
| `RING_SECONDS` | `20` (optional) | How long your cell rings before voicemail |
| `TEXTBACK_MESSAGE` | Optional | Defaults to the approved sample message |
| `SMTP_USER`, `SMTP_PASS`, `CONTACT_RECEIVER` | Already set for the contact form | Missed-call, voicemail and text emails use them |

## 2. Twilio number configuration

Business number: (469) 314-9514. Today its "A call comes in" points to the TwiML Bin "Forward to cell".
Keep that until the new site is live on ragxsolutions.com, then switch the number to these webhooks
(you make this change; nothing here touches your Twilio account). Keep the TwiML Bin so you can switch back.

Phone Numbers → Manage → Active numbers → (469) 314-9514:

- **Voice → A call comes in:** Webhook, `https://ragxsolutions.com/.netlify/functions/voice`, HTTP POST
- **Messaging → A message comes in:** Webhook, `https://ragxsolutions.com/.netlify/functions/sms`, HTTP POST

Use the full `/.netlify/functions/...` URL (not a redirect), or the signature check fails and Twilio gets a 403.
Calls, voicemail and missed-call emails work as soon as you switch, even before A2P approval. Only the texts wait.

## 3. When A2P is approved

1. Attach the number to the approved campaign (or its Messaging Service).
2. Set `SMS_ENABLED=true` in Netlify and redeploy.
3. Call the number from another phone, let it ring out, hang up. You should get a text-back on that phone
   and a "Missed call" text and email on yours.

## Replying to texts from your cell

Customer texts to the business number are forwarded to your cell. Reply to the business number with:

- `R your message` to answer the last customer who texted, or
- `+12145550123 your message` to text a specific number.

The customer sees the reply from the business number, not your cell. STOP and HELP are handled by Twilio's
built-in opt-out handling.

## Limits

- One text-back per caller per 12 hours.
- Voicemail recordings stay in Twilio; the email links to the call in the Twilio console.
