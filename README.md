# n8n-nodes-stentor

An [n8n](https://n8n.io) community node for the social media posting API. Publish or schedule a
post to every connected social account from one node. The supported platforms and their limits
are listed at https://stentor.dev/docs/platforms.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) ·
[Example](#example) · [Compatibility](#compatibility)

## Installation

Follow n8n's [community node installation guide](https://docs.n8n.io/integrations/community-nodes/installation/):
in n8n, open **Settings > Community nodes > Install** and enter `n8n-nodes-stentor`.

## Credentials

1. In the dashboard, open **API keys** and create a key. Start with a **test key**
   (`st_test_...`): it posts only to the mock platform and costs nothing. A **live key**
   (`st_live_...`) publishes for real and spends credits.
2. In n8n, create **Stentor API** credentials and paste the key. Leave **Base URL** as it is unless
   you use a local or staging API.

n8n checks the key against `GET /v1/usage` when you save.

## Operations

| Resource | Operation       | API call                         |
| -------- | --------------- | -------------------------------- |
| Post     | Create          | `POST /v1/posts` (now)           |
| Post     | Schedule        | `POST /v1/posts` (later)         |
| Post     | Add to Queue    | `POST /v1/posts` (`queue: true`) |
| Post     | Get             | `GET /v1/posts/{id}`             |
| Post     | Get Metrics     | `GET /v1/posts/{id}/metrics`     |
| Account  | Get Many        | `GET /v1/accounts`               |
| Account  | Get Metrics     | `GET /v1/accounts/{id}/metrics`  |
| Media    | Upload From URL | `POST /v1/media/import`          |
| Media    | Get             | `GET /v1/media/{id}`             |

- **Accounts** are picked from a list of your active connected accounts, or given as IDs.
- **Platform Options (JSON)** carries per-platform settings, such as a YouTube title and privacy
  status. With a test key, `{"mock": {"imitate": "x"}}` checks the post against X's rules.
- **Some platforms need approval.** As their rules require, a post to YouTube, TikTok, Pinterest or
  a LinkedIn Page made from n8n is not sent until someone approves it in the dashboard, under
  Approvals. That account shows `awaiting_approval` until then. Google Business Profile takes posts
  only from the dashboard.
- **X Thread (JSON)**, **Bluesky Thread (JSON)**, **Mastodon Thread (JSON)** and **Threads (Meta)
  Thread (JSON)** add follow-up posts on that platform, published as a reply chain under the first
  (`[{"text": "...", "media": ["MEDIA_ID"]}]`, up to 24). Each costs what a post costs there.
- **Idempotency Key**: set it to something unique per item (such as the triggering row's ID) so a
  retried execution does not post twice.
- **Add to Queue** schedules the post for the next free time slot of the posting schedule, set in
  the dashboard under Queue. The answer's `scheduled_at` is the slot it took.
- Publishing runs in the background: the answer has status `queued` or `scheduled`. Use **Post >
  Get** later, or a webhook (Webhook trigger node), to see each account's result.
- Uploaded media is ready to post when its status is `ready`.
- **Get Metrics** returns stored numbers for free when they are under an hour old. Reading from the
  platform costs credits (refunded if the platform fails); **Stored Only** never spends any.

The node can be used as a tool by n8n's AI Agent.

## Example

1. **Schedule Trigger** every morning.
2. **Google Sheets** reads the next row (text, image URL).
3. **Stentor > Media > Upload From URL** with the image URL.
4. **Stentor > Post > Create** with the accounts, the text and the media ID from step 3.

## Compatibility

Needs n8n 2.46.1 or later (the node uses `toPathSegment` in request paths).

## Resources

- [n8n setup guide and API docs](https://stentor.dev/docs/n8n)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## License

[MIT](https://opensource.org/licenses/MIT)
