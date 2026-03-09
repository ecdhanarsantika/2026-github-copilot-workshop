import {
  createPurchaseOrder,
  getOpenPoLines,
  getPurchaseOrderById,
  listPurchaseOrders,
  submitPurchaseOrder,
} from '../services/purchase-order-service.js';

const idParam = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
};

const errorSchema = {
  type: 'object',
  properties: { message: { type: 'string' } },
};

export default async function purchaseOrderRoutes(fastify) {
  fastify.get('/api/purchase-orders', {
    schema: {
      tags: ['Purchase Orders'],
      summary: 'List all purchase orders',
      response: {
        200: {
          type: 'object',
          properties: { items: { type: 'array', items: { type: 'object', additionalProperties: true } } },
        },
      },
    },
  }, async (request, reply) => {
    const items = await listPurchaseOrders(fastify.db);
    return { items };
  });

  fastify.post('/api/purchase-orders', {
    schema: {
      tags: ['Purchase Orders'],
      summary: 'Create a purchase order',
      body: {
        type: 'object',
        required: ['vendorName', 'lines'],
        properties: {
          vendorName: { type: 'string' },
          lines: {
            type: 'array',
            items: {
              type: 'object',
              required: ['prLineId', 'qtyOrdered', 'itemCode', 'itemName', 'uom', 'siteCode'],
              properties: {
                prLineId: { type: 'string' },
                qtyOrdered: { type: 'number' },
                unitPrice: { type: 'number' },
                itemCode: { type: 'string' },
                itemName: { type: 'string' },
                uom: { type: 'string' },
                siteCode: { type: 'string' },
                requiredDate: { type: 'string', nullable: true },
              },
            },
          },
        },
      },
      response: {
        201: { type: 'object', additionalProperties: true },
        400: errorSchema,
        422: errorSchema,
      },
    },
  }, async (request, reply) => {
    try {
      const purchaseOrder = await createPurchaseOrder(fastify.db, request.body);
      reply.code(201);
      return purchaseOrder;
    } catch (error) {
      if (error.statusCode) {
        reply.code(error.statusCode);
        return { message: error.message };
      }

      throw error;
    }
  });

  fastify.post('/api/purchase-orders/:id/submit', {
    schema: {
      tags: ['Purchase Orders'],
      summary: 'Submit a purchase order',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
        422: errorSchema,
      },
    },
  }, async (request, reply) => {
    try {
      const purchaseOrder = await submitPurchaseOrder(fastify.db, request.params.id);
      if (!purchaseOrder) {
        reply.code(404);
        return { message: 'Purchase order not found' };
      }

      return purchaseOrder;
    } catch (error) {
      if (error.statusCode) {
        reply.code(error.statusCode);
        return { message: error.message };
      }

      throw error;
    }
  });

  fastify.get('/api/purchase-orders/:id', {
    schema: {
      tags: ['Purchase Orders'],
      summary: 'Get a purchase order by ID',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
      },
    },
  }, async (request, reply) => {
    const purchaseOrder = await getPurchaseOrderById(fastify.db, request.params.id);
    if (!purchaseOrder) {
      reply.code(404);
      return { message: 'Purchase order not found' };
    }

    return purchaseOrder;
  });

  fastify.get('/api/purchase-orders/:id/open-lines', {
    schema: {
      tags: ['Purchase Orders'],
      summary: 'Get open lines for a purchase order',
      params: idParam,
      response: {
        200: { type: 'object', additionalProperties: true },
        404: errorSchema,
      },
    },
  }, async (request, reply) => {
    const payload = await getOpenPoLines(fastify.db, request.params.id);
    if (!payload) {
      reply.code(404);
      return { message: 'Purchase order not found' };
    }

    return payload;
  });
}
