import { v4 as uuidv4 } from 'uuid';

// ── Mappers ──────────────────────────────────────────────

function mapBookmark(row) {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    entityNumber: row.entity_number || null,
    entityStatus: row.entity_status || null,
    createdAt: row.created_at,
  };
}

// ── Service functions ─────────────────────────────────────

export async function listBookmarks(db) {
  const result = await db.query(`
    SELECT
      b.id,
      b.entity_type,
      b.entity_id,
      b.created_at,
      CASE
        WHEN b.entity_type = 'PR' THEN pr.pr_number
        WHEN b.entity_type = 'PO' THEN po.po_number
        WHEN b.entity_type = 'GR' THEN gr.gr_number
      END AS entity_number,
      CASE
        WHEN b.entity_type = 'PR' THEN pr.status
        WHEN b.entity_type = 'PO' THEN po.status
        WHEN b.entity_type = 'GR' THEN gr.status
      END AS entity_status
    FROM bookmarks b
    LEFT JOIN purchase_requisitions pr ON b.entity_type = 'PR' AND b.entity_id = pr.id
    LEFT JOIN purchase_orders po ON b.entity_type = 'PO' AND b.entity_id = po.id
    LEFT JOIN goods_receipts gr ON b.entity_type = 'GR' AND b.entity_id = gr.id
    ORDER BY b.created_at DESC
  `);
  return result.rows.map(mapBookmark);
}

export async function isBookmarked(db, entityType, entityId) {
  const result = await db.query(
    'SELECT id FROM bookmarks WHERE entity_type = $1 AND entity_id = $2',
    [entityType, entityId],
  );
  return result.rows.length > 0;
}

export async function toggleBookmark(db, entityType, entityId) {
  const existing = await db.query(
    'SELECT id FROM bookmarks WHERE entity_type = $1 AND entity_id = $2',
    [entityType, entityId],
  );

  if (existing.rows.length > 0) {
    await db.query(
      'DELETE FROM bookmarks WHERE entity_type = $1 AND entity_id = $2',
      [entityType, entityId],
    );
    return { bookmarked: false };
  }

  await db.query(
    'INSERT INTO bookmarks (id, entity_type, entity_id) VALUES ($1, $2, $3)',
    [uuidv4(), entityType, entityId],
  );
  return { bookmarked: true };
}
