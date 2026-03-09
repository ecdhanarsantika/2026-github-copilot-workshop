import { jest, describe, test, expect } from '@jest/globals';
import {
  listBookmarks,
  isBookmarked,
  toggleBookmark,
} from '../../src/services/bookmark-service.js';

// ── Helpers ──────────────────────────────────────────────

function mockDb(queryFn) {
  return {
    query: jest.fn(queryFn || (() => ({ rows: [], rowCount: 0 }))),
  };
}

// ── listBookmarks ─────────────────────────────────────────

describe('listBookmarks', () => {
  test('returns mapped bookmark items', async () => {
    const db = mockDb(() => ({
      rows: [
        {
          id: 'bm-001',
          entity_type: 'PR',
          entity_id: 'pr-id-001',
          created_at: new Date('2026-01-01'),
          entity_number: 'PR-2026-0001',
          entity_status: 'APPROVED',
        },
      ],
      rowCount: 1,
    }));

    const items = await listBookmarks(db);

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: 'bm-001',
      entityType: 'PR',
      entityId: 'pr-id-001',
      entityNumber: 'PR-2026-0001',
      entityStatus: 'APPROVED',
    });
  });

  test('returns empty array when no bookmarks', async () => {
    const db = mockDb(() => ({ rows: [], rowCount: 0 }));
    const items = await listBookmarks(db);
    expect(items).toEqual([]);
  });
});

// ── isBookmarked ──────────────────────────────────────────

describe('isBookmarked', () => {
  test('returns true when bookmark exists', async () => {
    const db = mockDb(() => ({ rows: [{ id: 'bm-001' }], rowCount: 1 }));
    const result = await isBookmarked(db, 'PR', 'pr-id-001');
    expect(result).toBe(true);
  });

  test('returns false when bookmark does not exist', async () => {
    const db = mockDb(() => ({ rows: [], rowCount: 0 }));
    const result = await isBookmarked(db, 'PR', 'pr-id-999');
    expect(result).toBe(false);
  });
});

// ── toggleBookmark ────────────────────────────────────────

describe('toggleBookmark – add bookmark', () => {
  test('inserts bookmark and returns bookmarked: true when not already bookmarked', async () => {
    const queries = [];
    const db = mockDb((sql, params) => {
      queries.push(sql.trim());
      // First SELECT returns nothing (not bookmarked yet)
      if (sql.includes('SELECT id FROM bookmarks')) {
        return { rows: [], rowCount: 0 };
      }
      // INSERT
      return { rows: [], rowCount: 1 };
    });

    const result = await toggleBookmark(db, 'PO', 'po-id-001');

    expect(result).toEqual({ bookmarked: true });
    const insertCall = queries.find((q) => q.startsWith('INSERT'));
    expect(insertCall).toBeDefined();
  });
});

describe('toggleBookmark – remove bookmark', () => {
  test('deletes bookmark and returns bookmarked: false when already bookmarked', async () => {
    const queries = [];
    const db = mockDb((sql) => {
      queries.push(sql.trim());
      // SELECT returns existing bookmark
      if (sql.includes('SELECT id FROM bookmarks')) {
        return { rows: [{ id: 'bm-existing' }], rowCount: 1 };
      }
      // DELETE
      return { rows: [], rowCount: 1 };
    });

    const result = await toggleBookmark(db, 'PR', 'pr-id-001');

    expect(result).toEqual({ bookmarked: false });
    const deleteCall = queries.find((q) => q.startsWith('DELETE'));
    expect(deleteCall).toBeDefined();
  });
});
