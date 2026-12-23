import type { INodeProperties } from 'n8n-workflow';
import { metricsCacheOptions } from './metrics';

/**
 * Accounts: get many (GET /v1/accounts, cursor pagination) and get metrics
 * (GET /v1/accounts/{id}/metrics); docs/api.md.
 */
const forGetMany = { resource: ['account'], operation: ['getAll'] };

export const accountOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: { show: { resource: ['account'] } },
    options: [
      {
        name: 'Get Many',
        value: 'getAll',
        description: 'List connected social accounts',
        action: 'Get many accounts',
        routing: {
          request: { method: 'GET', url: '/v1/accounts' },
          output: {
            postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }],
          },
        },
      },
      {
        name: 'Get Metrics',
        value: 'getMetrics',
        description:
          'Get followers, following and posts of an account, where its platform reports them. Numbers under an hour old are free; reading from the platform costs credits.',
        action: 'Get account metrics',
        routing: { request: { method: 'GET' } },
      },
    ],
    default: 'getAll',
  },
];

export const accountFields: INodeProperties[] = [
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    default: false,
    description: 'Whether to return all results or only up to a given limit',
    displayOptions: { show: forGetMany },
    routing: {
      send: { paginate: '={{ $value }}', type: 'query', property: 'limit', value: '100' },
      operations: {
        pagination: {
          type: 'generic',
          properties: {
            continue: '={{ !!$response.body.next_cursor }}',
            request: { qs: { cursor: '={{ $response.body.next_cursor }}' } },
          },
        },
      },
    },
  },
  {
    displayName: 'Limit',
    name: 'limit',
    type: 'number',
    default: 50,
    typeOptions: { minValue: 1, maxValue: 100 },
    description: 'Max number of results to return',
    displayOptions: { show: { ...forGetMany, returnAll: [false] } },
    routing: {
      send: { type: 'query', property: 'limit' },
      output: { maxResults: '={{$value}}' },
    },
  },
  {
    displayName: 'Filters',
    name: 'filters',
    type: 'collection',
    placeholder: 'Add Filter',
    default: {},
    displayOptions: { show: forGetMany },
    options: [
      {
        displayName: 'Platform',
        name: 'platform',
        type: 'string',
        default: '',
        placeholder: 'bluesky',
        description: 'Only accounts on this platform, by its ID (e.g. bluesky, x, linkedin)',
        routing: { send: { type: 'query', property: 'platform' } },
      },
      {
        displayName: 'Profile ID',
        name: 'profileId',
        type: 'string',
        default: '',
        description: 'Only accounts in this profile',
        routing: { send: { type: 'query', property: 'profile_id' } },
      },
      {
        displayName: 'Status',
        name: 'status',
        type: 'options',
        options: [
          { name: 'Active', value: 'active' },
          { name: 'Needs Reconnect', value: 'needs_reconnect' },
          { name: 'Revoked', value: 'revoked' },
        ],
        default: 'active',
        routing: { send: { type: 'query', property: 'status' } },
      },
    ],
  },
  {
    displayName: 'Account ID',
    name: 'accountId',
    type: 'string',
    required: true,
    default: '',
    description: 'The ID of a connected account',
    displayOptions: { show: { resource: ['account'], operation: ['getMetrics'] } },
    routing: { request: { url: '=/v1/accounts/{{ toPathSegment($value) }}/metrics' } },
  },
  {
    displayName: 'Options',
    name: 'metricsOptions',
    type: 'collection',
    placeholder: 'Add Option',
    default: {},
    displayOptions: { show: { resource: ['account'], operation: ['getMetrics'] } },
    options: metricsCacheOptions,
  },
];
