import type { INodeProperties } from 'n8n-workflow';
import { brand } from '../brand';
import { metricsCacheOptions } from './metrics';

/**
 * Posts: create (publish now), schedule, add to queue, get and get metrics (POST /v1/posts,
 * GET /v1/posts/{id}, GET /v1/posts/{id}/metrics; docs/api.md). Every created post carries
 * `source: "n8n"`.
 */
const forCreateAndSchedule = {
  resource: ['post'],
  operation: ['addToQueue', 'create', 'schedule'],
};

export const postOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: { show: { resource: ['post'] } },
    options: [
      {
        name: 'Add to Queue',
        value: 'addToQueue',
        description:
          "Schedule a post for the next free time slot of the posting schedule (the account's own, or else the profile's)",
        action: 'Add a post to the queue',
        routing: { request: { method: 'POST', url: '/v1/posts' } },
      },
      {
        name: 'Create',
        value: 'create',
        description: 'Publish a post now to one or more accounts',
        action: 'Publish a post now',
        routing: { request: { method: 'POST', url: '/v1/posts' } },
      },
      {
        name: 'Get',
        value: 'get',
        description: 'Get a post with the result for each account',
        action: 'Get a post',
        routing: { request: { method: 'GET' } },
      },
      {
        name: 'Get Metrics',
        value: 'getMetrics',
        description:
          'Get likes, reposts, views and more for each account of a published post. Numbers under an hour old are free; reading from the platform costs credits.',
        action: 'Get post metrics',
        routing: { request: { method: 'GET' } },
      },
      {
        name: 'Schedule',
        value: 'schedule',
        description: 'Schedule a post for later',
        action: 'Schedule a post',
        routing: { request: { method: 'POST', url: '/v1/posts' } },
      },
    ],
    default: 'create',
  },
];

/**
 * Follow-up posts on one platform, as platform_options.<platform>.thread. n8n deep-merges each
 * field's body (lodash merge), so this lands inside whatever Platform Options sent.
 */
function threadField(platform: string, displayName: string, name: string): INodeProperties {
  return {
    displayName,
    name: `${platform}Thread`,
    type: 'json',
    default: '[]',
    description: `Follow-up posts published on ${name} as a reply chain under the first post, up to 24: [{"text": "Second post"}, {"text": "Third", "media": ["MEDIA_ID"]}]. Each is checked like a post and costs what a post costs. Same as platform_options.${platform}.thread.`,
    routing: {
      send: {
        type: 'body',
        property: `platform_options.${platform}.thread`,
        propertyInDotNotation: true,
        value: '={{ typeof $value === "string" ? JSON.parse($value || "[]") : $value }}',
      },
    },
  };
}

export const postFields: INodeProperties[] = [
  {
    displayName: 'Account Names or IDs',
    name: 'accounts',
    type: 'multiOptions',
    required: true,
    default: [],
    description:
      'Connected accounts to post to, all in the same profile. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
    typeOptions: {
      loadOptions: {
        routing: {
          request: {
            method: 'GET',
            url: '/v1/accounts',
            qs: { status: 'active', limit: 100 },
          },
          output: {
            postReceive: [
              { type: 'rootProperty', properties: { property: 'data' } },
              {
                type: 'setKeyValue',
                properties: {
                  name: '={{$responseItem.platform}}: {{$responseItem.display_name || $responseItem.username || $responseItem.id}}',
                  value: '={{$responseItem.id}}',
                },
              },
              { type: 'sort', properties: { key: 'name' } },
            ],
          },
        },
      },
    },
    displayOptions: { show: forCreateAndSchedule },
    routing: {
      send: {
        type: 'body',
        property: 'accounts',
        value:
          '={{ (Array.isArray($value) ? $value : String($value).split(",")).map(v => String(v).trim()).filter(Boolean) }}',
      },
    },
  },
  {
    displayName: 'Text',
    name: 'content',
    type: 'string',
    typeOptions: { rows: 4 },
    default: '',
    description: `The post text. Each platform has its own length limit; see the platform docs at ${brand.docsUrl}.`,
    displayOptions: { show: forCreateAndSchedule },
    routing: { send: { type: 'body', property: 'content' } },
  },
  {
    displayName: 'Scheduled At',
    name: 'scheduledAt',
    type: 'dateTime',
    required: true,
    default: '',
    description:
      "When to publish, in the workflow's time zone unless the value has its own offset. Publishes within about 15 seconds of this time.",
    displayOptions: { show: { resource: ['post'], operation: ['schedule'] } },
    routing: {
      send: {
        type: 'body',
        property: 'scheduled_at',
        value: '={{ DateTime.fromISO(String($value)).toISO() }}',
      },
    },
  },
  {
    displayName: 'Queue',
    name: 'queue',
    type: 'hidden',
    default: true,
    displayOptions: { show: { resource: ['post'], operation: ['addToQueue'] } },
    routing: { send: { type: 'body', property: 'queue' } },
  },
  {
    displayName: 'Source',
    name: 'source',
    type: 'hidden',
    default: 'n8n',
    displayOptions: { show: forCreateAndSchedule },
    routing: { send: { type: 'body', property: 'source' } },
  },
  {
    displayName: 'Additional Fields',
    name: 'additionalFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: { show: forCreateAndSchedule },
    options: [
      threadField('bluesky', 'Bluesky Thread (JSON)', 'Bluesky'),
      {
        displayName: 'Idempotency Key',
        name: 'idempotencyKey',
        type: 'string',
        default: '',
        description:
          'Any unique string, such as the ID of the item that triggered the workflow. A retry with the same key returns the first answer instead of posting twice.',
        routing: { request: { headers: { 'Idempotency-Key': '={{$value}}' } } },
      },
      threadField('mastodon', 'Mastodon Thread (JSON)', 'Mastodon'),
      {
        displayName: 'Media IDs',
        name: 'media',
        type: 'string',
        default: '',
        description:
          'Comma-separated media IDs from the Media resource (Upload From URL). The media must be ready.',
        routing: {
          send: {
            type: 'body',
            property: 'media',
            value: '={{ String($value).split(",").map(v => v.trim()).filter(Boolean) }}',
          },
        },
      },
      {
        displayName: 'Platform Options (JSON)',
        name: 'platformOptions',
        type: 'json',
        default: '{}',
        description:
          'Per-platform options keyed by platform, e.g. {"youtube": {"title": "...", "privacy_status": "public", "made_for_kids": false}}. Posts to YouTube, TikTok, Pinterest and LinkedIn Pages wait until someone approves them in the dashboard (Approvals). With a test key, {"mock": {"imitate": "x"}} checks the post against that platform\'s rules.',
        routing: {
          send: {
            type: 'body',
            property: 'platform_options',
            value: '={{ typeof $value === "string" ? JSON.parse($value || "{}") : $value }}',
          },
        },
      },
      {
        displayName: 'Save as Draft',
        name: 'draft',
        type: 'boolean',
        default: false,
        description: 'Whether to save the post without publishing or scheduling it',
        routing: { send: { type: 'body', property: 'draft' } },
      },
      threadField('threads', 'Threads (Meta) Thread (JSON)', 'Threads'),
      threadField('x', 'X Thread (JSON)', 'X'),
    ],
  },
  {
    displayName: 'Post ID',
    name: 'postId',
    type: 'string',
    required: true,
    default: '',
    description: 'The ID of the post',
    displayOptions: { show: { resource: ['post'], operation: ['get'] } },
    routing: { request: { url: '=/v1/posts/{{ toPathSegment($value) }}' } },
  },
  {
    displayName: 'Post ID',
    name: 'metricsPostId',
    type: 'string',
    required: true,
    default: '',
    description: 'The ID of a published post',
    displayOptions: { show: { resource: ['post'], operation: ['getMetrics'] } },
    routing: { request: { url: '=/v1/posts/{{ toPathSegment($value) }}/metrics' } },
  },
  {
    displayName: 'Options',
    name: 'metricsOptions',
    type: 'collection',
    placeholder: 'Add Option',
    default: {},
    displayOptions: { show: { resource: ['post'], operation: ['getMetrics'] } },
    options: [
      {
        displayName: 'Account ID',
        name: 'accountId',
        type: 'string',
        default: '',
        description: "Only this account's result",
        routing: { send: { type: 'query', property: 'account_id' } },
      },
      ...metricsCacheOptions,
    ],
  },
];
