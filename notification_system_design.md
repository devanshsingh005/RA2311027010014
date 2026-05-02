## Stage 1

### REST API Design

The notification platform supports students receiving real-time updates for Placements, Events, and Results.

Core actions:
1. Fetch all notifications for a logged-in student
2. Mark a notification as read
3. Mark all notifications as read
4. Fetch unread notification count
5. Fetch priority inbox (top N notifications)
6. Send a notification (admin/HR action)

Endpoints:
- GET `/api/v1/notifications?studentID={id}&page={n}&limit={n}`
- GET `/api/v1/notifications/unread-count?studentID={id}`
- PATCH `/api/v1/notifications/:notificationID/read`
- PATCH `/api/v1/notifications/read-all?studentID={id}`
- GET `/api/v1/notifications/priority?studentID={id}&limit={n}`
- POST `/api/v1/notifications` (admin only)
- POST `/api/v1/notifications/notify-all` (admin/HR only)

Headers:
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

Sample response for GET `/api/v1/notifications`:
```json
{
  "notifications": [
    {
      "id": "uuid",
      "type": "Placement | Result | Event",
      "message": "string",
      "isRead": false,
      "createdAt": "2026-04-22T17:51:30Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5000000
  }
}
```

Sample response for PATCH `/api/v1/notifications/:id/read`:
```json
{ "success": true, "notificationID": "uuid" }
```

Sample request for POST `/api/v1/notifications`:
```json
{
  "studentID": "uuid",
  "type": "Placement",
  "message": "Infosys hiring drive on May 10"
}
```

Real-time mechanism: SSE
- Endpoint: `GET /api/v1/notifications/stream?studentID={id}`
- Push format: `data: { ...notification }\n\n`
- Reasoning: unidirectional server-to-client updates, simpler than WebSockets, native reconnect support

## Stage 2

### Database Schema & Storage

Chosen DB: PostgreSQL.

Reasoning:
- Relational modeling is natural for student-to-notifications relationships
- Strong multi-column index support
- ACID guarantees for read state updates

Schema:
```sql
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TYPE notification_type AS ENUM ('Placement', 'Result', 'Event');

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_student_unread
  ON notifications(student_id, is_read, created_at DESC);
```

Queries:
```sql
SELECT id, type, message, is_read, created_at
FROM notifications
WHERE student_id = $1
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;
```

```sql
SELECT COUNT(*) FROM notifications
WHERE student_id = $1 AND is_read = FALSE;
```

```sql
UPDATE notifications SET is_read = TRUE
WHERE id = $1 AND student_id = $2;
```

```sql
UPDATE notifications SET is_read = TRUE
WHERE student_id = $1 AND is_read = FALSE;
```

Scale challenges at 50,000 students and 5,000,000 notifications:
- Slow full-table scans without proper indexing
- Large bulk update pressure for mark-all-read operations
- SSE connection resource management requirements
- Storage growth requires archival policy

## Stage 3

### Query Optimization

Original slow query:
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
```

Issues:
1. `SELECT *` fetches unnecessary columns and increases I/O
2. Missing composite index can force full scan
3. Polling-heavy workload amplifies repeated slow scans

Why not index every column?
- Excessive index storage
- Slower inserts/updates due to index maintenance overhead
- Poor write throughput under high ingest volume

Recommended index:
```sql
CREATE INDEX idx_notifications_student_unread_date
  ON notifications(student_id, is_read, created_at DESC);
```

Complexity impact:
- Before: near O(N) scan over large table
- After: index-guided retrieval near O(log N + K)

Placement recipients in the last 7 days:
```sql
SELECT DISTINCT student_id
FROM notifications
WHERE type = 'Placement'
  AND created_at >= NOW() - INTERVAL '7 days';
```

## Stage 4

### Performance: Caching Strategy

Problem: Frequent reads can overload DB.

Strategy 1: Redis unread cache per student
- Cache key: `notifications:{studentID}:unread`
- TTL: 60 seconds
- Invalidate on read-state changes
- Tradeoff: minor staleness window

Strategy 2: Pagination / cursor fetching
- Fetch limited page windows (e.g., 20 items)
- Lower per-request payload and DB work
- Tradeoff: slightly more frontend complexity

Strategy 3: SSE push for new notifications
- Reduce polling by pushing new updates
- Tradeoff: requires robust connection handling at scale

Best combined strategy:
- Redis cache + pagination + SSE

## Stage 5

### Reliable Notify-All Redesign

Problems in naive sequential flow:
1. Sequential latency is too high at 50,000 users
2. Failure handling is weak with no robust retries
3. DB + external side effects tightly coupled
4. No idempotency protection for retries/restarts

Redesigned pattern:
1. Bulk insert notifications to DB as source of truth
2. Publish one queue job per student for side effects
3. Worker pool handles concurrent email/push delivery
4. Retry with exponential backoff and stable idempotency keys

Example pseudocode:
```typescript
async function notify_all(student_ids: string[], message: string): Promise<void> {
  await db.bulkInsert(student_ids.map(id => ({
    student_id: id,
    message,
    type: "Placement",
    is_read: false,
    created_at: new Date()
  })));

  for (const student_id of student_ids) {
    await notificationQueue.add(
      "send-notification",
      { student_id, message },
      {
        attempts: 5,
        backoff: { type: "exponential", delay: 2000 },
        jobId: `notify-${student_id}-${Date.now()}`
      }
    );
  }
}

notificationQueue.process("send-notification", 50, async (job) => {
  const { student_id, message } = job.data;
  await send_email(student_id, message);
  await push_to_app(student_id, message);
});
```

## Stage 6

### Priority Inbox

Priority score:
- `typeWeight * 1000 + recencyScore`
- Type weights: Placement=3, Result=2, Event=1
- Recency score normalized to 0-999 based on timestamp relative to latest timestamp

Heap-based ranking:
- Maintain min-heap of size N
- For each notification:
  - compute score
  - push if heap not full
  - else replace root if higher score appears
- Extract and sort descending to return top-N results

Time complexity:
- `O(M log N)` for M notifications and top N selection

Reference implementation target:
- `notification_app_be/src/service/priorityInbox.service.ts`
