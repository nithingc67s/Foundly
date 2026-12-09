export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Foundly Public Lost & Found API',
    version: '1.0.0',
    description:
      'REST API for reporting lost belongings, publishing found items, searching listings, submitting ownership claims, tracking progress without public accounts, and protected administrative moderation.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Foundly API v1',
    },
  ],
  components: {
    securitySchemes: {
      BearerAdminAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'HMAC-Token',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Liveness & readiness check',
        responses: {
          200: { description: 'Service and database healthy' },
          503: { description: 'Database unavailable' },
        },
      },
    },
    '/items': {
      get: {
        summary: 'List items with server-side pagination and filtering',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'reportType', in: 'query', schema: { type: 'string', enum: ['LOST', 'FOUND'] } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'location', in: 'query', schema: { type: 'string' } },
          { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest', 'date_desc', 'date_asc'] } },
        ],
        responses: { 200: { description: 'Paginated public items' } },
      },
    },
    '/items/search': {
      get: {
        summary: 'Full-text and filtered search across items',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'reportType', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Matching items' } },
      },
    },
    '/items/{reference}': {
      get: {
        summary: 'Get sanitized public item details by itemReference',
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Item details without private contact or verification answers' },
          404: { description: 'Item not found' },
        },
      },
    },
    '/items/lost': {
      post: {
        summary: 'Submit a lost-item report',
        responses: { 201: { description: 'Created report with tracking secret' } },
      },
    },
    '/items/found': {
      post: {
        summary: 'Submit a found-item report',
        responses: { 201: { description: 'Created report with tracking secret' } },
      },
    },
    '/items/{reference}/claims': {
      post: {
        summary: 'Submit a private ownership claim for an item',
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 201: { description: 'Claim submitted with private claim reference' } },
      },
    },
    '/tracking/{reference}': {
      get: {
        summary: 'Public read-only progress timeline for a report reference',
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Public milestone status' } },
      },
    },
    '/tracking/verify': {
      post: {
        summary: 'Verify tracking secret to unlock private report management & claim review',
        responses: { 200: { description: 'Verified report details and claims' } },
      },
    },
    '/locations': {
      get: { summary: 'List registered community locations', responses: { 200: { description: 'Locations list' } } },
    },
    '/locations/suggestions': {
      post: { summary: 'Suggest a new community location', responses: { 201: { description: 'Location recorded' } } },
    },
    '/analytics/public': {
      get: { summary: 'Live public platform metrics from MongoDB', responses: { 200: { description: 'Counts of active lost, active found, and returned items' } } },
    },
    '/admin/items': {
      get: { summary: 'Protected admin item moderation list', security: [{ BearerAdminAuth: [] }], responses: { 200: { description: 'Items list' } } },
    },
    '/admin/claims': {
      get: { summary: 'Protected admin claims moderation queue', security: [{ BearerAdminAuth: [] }], responses: { 200: { description: 'Claims queue' } } },
    },
    '/admin/claims/{id}': {
      patch: { summary: 'Approve or reject a claim with audit trail', security: [{ BearerAdminAuth: [] }], responses: { 200: { description: 'Claim updated' } } },
    },
    '/admin/items/{id}/status': {
      patch: { summary: 'Update item status following validated transitions', security: [{ BearerAdminAuth: [] }], responses: { 200: { description: 'Item status updated' } } },
    },
    '/admin/items/{id}': {
      delete: { summary: 'Remove fraudulent or spam item listing', security: [{ BearerAdminAuth: [] }], responses: { 200: { description: 'Item deleted' } } },
    },
    '/admin/analytics': {
      get: { summary: 'Protected administrative analytics & audit logs', security: [{ BearerAdminAuth: [] }], responses: { 200: { description: 'Platform metrics and audit logs' } } },
    },
  },
};
