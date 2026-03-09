import {
  isBookmarked,
  listBookmarks,
  toggleBookmark,
} from '../services/bookmark-service.js';

const errorSchema = {
  type: 'object',
  properties: { message: { type: 'string' } },
};

const VALID_ENTITY_TYPES = ['PR', 'PO', 'GR'];

export default async function bookmarkRoutes(fastify) {
  fastify.get('/api/bookmarks', {
    schema: {
      tags: ['Bookmarks'],
      summary: 'List all bookmarks',
      response: {
        200: {
          type: 'object',
          properties: {
            items: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
        },
      },
    },
  }, async (request, reply) => {
    const items = await listBookmarks(fastify.db);
    return { items };
  });

  fastify.get('/api/bookmarks/status', {
    schema: {
      tags: ['Bookmarks'],
      summary: 'Check if an entity is bookmarked',
      querystring: {
        type: 'object',
        required: ['entityType', 'entityId'],
        properties: {
          entityType: { type: 'string', enum: VALID_ENTITY_TYPES },
          entityId: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: { bookmarked: { type: 'boolean' } },
        },
        400: errorSchema,
      },
    },
  }, async (request, reply) => {
    const { entityType, entityId } = request.query;
    if (!VALID_ENTITY_TYPES.includes(entityType)) {
      reply.code(400);
      return { message: 'entityType must be PR, PO, or GR' };
    }
    const bookmarked = await isBookmarked(fastify.db, entityType, entityId);
    return { bookmarked };
  });

  fastify.post('/api/bookmarks/toggle', {
    schema: {
      tags: ['Bookmarks'],
      summary: 'Toggle bookmark for an entity (add if not bookmarked, remove if bookmarked)',
      body: {
        type: 'object',
        required: ['entityType', 'entityId'],
        properties: {
          entityType: { type: 'string', enum: VALID_ENTITY_TYPES },
          entityId: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: { bookmarked: { type: 'boolean' } },
        },
        400: errorSchema,
      },
    },
  }, async (request, reply) => {
    const { entityType, entityId } = request.body;
    if (!VALID_ENTITY_TYPES.includes(entityType)) {
      reply.code(400);
      return { message: 'entityType must be PR, PO, or GR' };
    }
    try {
      const result = await toggleBookmark(fastify.db, entityType, entityId);
      return result;
    } catch (error) {
      if (error.statusCode) {
        reply.code(error.statusCode);
        return { message: error.message };
      }
      throw error;
    }
  });
}
