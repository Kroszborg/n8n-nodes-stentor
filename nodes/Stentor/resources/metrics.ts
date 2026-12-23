import type { INodeProperties } from 'n8n-workflow';

/**
 * The cache flags of the metrics endpoints (GET /v1/posts/{id}/metrics and
 * GET /v1/accounts/{id}/metrics; docs/analytics.md), shared by the Post and Account resources.
 */
export const metricsCacheOptions: INodeProperties[] = [
  {
    displayName: 'Refresh',
    name: 'refresh',
    type: 'boolean',
    default: false,
    description:
      'Whether to read from the platform even when the stored numbers are under an hour old. Costs credits.',
    routing: {
      send: { type: 'query', property: 'refresh', value: '={{ $value ? "true" : "false" }}' },
    },
  },
  {
    displayName: 'Stored Only',
    name: 'cachedOnly',
    type: 'boolean',
    default: false,
    description:
      'Whether to return only the stored numbers, without calling the platform. Free. Cannot be combined with Refresh.',
    routing: {
      send: { type: 'query', property: 'cached_only', value: '={{ $value ? "true" : "false" }}' },
    },
  },
];
