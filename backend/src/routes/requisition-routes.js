import {
  approveRequisition,
  createRequisition,
  getRequisitionById,
  getRequisitionOpenLines,
  listRequisitions,
  submitRequisition,
} from '../services/requisition-service.js';

const idParam = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
};

const errorSchema = {
  type: 'object',
  properties: { message: { type: 'string' } },
};

export default async function requisitionRoutes(fastify) {
  fastify.get('/api/requisitions', {
    schema: {
      tags: ['Requisitions'],
      summary: 'List all requisitions',
      response: {
        200: {
          type: 'object',
          properties: { items: { type: 'array', items: { type: 'object', additionalProperties: true } } },
        },
      },
    },
  }, async (request, reply) => {
    const items = await listRequisitions(fastify.db);
    return { items };
  });

  fastify.post('/api/requisitions', {
    schema: {
      tags: ['Requisitions'],
      summary: 'Create a requisition',
      body: {
        type: 'object',
        required: ['title', 'lines'],
        properties: {
          title: { type: 'string' },
          requester: { type: 'string' },
          lines: {
            type: 'array',
            items: {
              type: 'object',
              required: ['description', 'qty', 'unit_price'],
              properties: {
                description: { type: 'string' },
                qty: { type: 'number' },
                unit_price: { type: 'number' },
              },
            },
          },
        },
      },
      response: {
        201: { type: 'object', additionalProperties: true },
        400: errorSchema,
      },
    },
  }, async (request, reply) => {
    try {
      const requisition = await createRequisition(fastify.db, request.body);
      reply.code(201);
      return requisition;
    } catch (error) {
      if (error.statusCode) {
        reply.code(error.statusCode);
        return { message: error.message };
      }

      throw error;
    }
  });

  fastify.post('/api/requisitions/:id/submit', {
    schema: {
      tags: ['Requisitions'],
      summary: 'Submit a requisition for approval',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
        409: errorSchema,
      },
    },
  }, async (request, reply) => {
    try {
      const requisition = await submitRequisition(fastify.db, request.params.id);
      if (!requisition) {
        reply.code(404);
        return { message: 'Requisition not found' };
      }

      return requisition;
    } catch (error) {
      if (error.statusCode) {
        reply.code(error.statusCode);
        return { message: error.message };
      }

      throw error;
    }
  });

  fastify.post('/api/requisitions/:id/approve', {
    schema: {
      tags: ['Requisitions'],
      summary: 'Approve a submitted requisition',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
        409: errorSchema,
      },
    },
  }, async (request, reply) => {
    try {
      const requisition = await approveRequisition(fastify.db, request.params.id);
      if (!requisition) {
        reply.code(404);
        return { message: 'Requisition not found' };
      }

      return requisition;
    } catch (error) {
      if (error.statusCode) {
        reply.code(error.statusCode);
        return { message: error.message };
      }

      throw error;
    }
  });

  fastify.get('/api/requisitions/:id', {
    schema: {
      tags: ['Requisitions'],
      summary: 'Get a requisition by ID',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
      },
    },
  }, async (request, reply) => {
    const requisition = await getRequisitionById(fastify.db, request.params.id);
    if (!requisition) {
      reply.code(404);
      return { message: 'Requisition not found' };
    }

    return requisition;
  });

  fastify.get('/api/requisitions/:id/open-lines', {
    schema: {
      tags: ['Requisitions'],
      summary: 'Get open (unallocated) lines for a requisition',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
      },
    },
  }, async (request, reply) => {
    const payload = await getRequisitionOpenLines(fastify.db, request.params.id);
    if (!payload) {
      reply.code(404);
      return { message: 'Requisition not found' };
    }

    return payload;
  });
}
