import type { INodeProperties } from 'n8n-workflow';

/** Media: upload from a URL and get (POST /v1/media/import, GET /v1/media/{id}; docs/api.md). */
export const mediaOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: { show: { resource: ['media'] } },
    options: [
      {
        name: 'Get',
        value: 'get',
        description: 'Get a media item and its processing status',
        action: 'Get a media item',
        routing: { request: { method: 'GET' } },
      },
      {
        name: 'Upload From URL',
        value: 'upload',
        description:
          'Import an image or video from a public URL. It is ready to post once its status is "ready".',
        action: 'Upload media from a URL',
        routing: { request: { method: 'POST', url: '/v1/media/import' } },
      },
    ],
    default: 'upload',
  },
];

export const mediaFields: INodeProperties[] = [
  {
    displayName: 'File URL',
    name: 'url',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'https://example.com/photo.jpg',
    description:
      'Public http(s) URL of the file. JPEG, PNG, GIF, WebP (up to 50 MB) or MP4, MOV, WebM (up to 4 GB).',
    displayOptions: { show: { resource: ['media'], operation: ['upload'] } },
    routing: { send: { type: 'body', property: 'url' } },
  },
  {
    displayName: 'Additional Fields',
    name: 'additionalFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: { show: { resource: ['media'], operation: ['upload'] } },
    options: [
      {
        displayName: 'File Name',
        name: 'filename',
        type: 'string',
        default: '',
        description: 'Name to keep with the file',
        routing: { send: { type: 'body', property: 'filename' } },
      },
    ],
  },
  {
    displayName: 'Media ID',
    name: 'mediaId',
    type: 'string',
    required: true,
    default: '',
    description: 'The ID of the media item',
    displayOptions: { show: { resource: ['media'], operation: ['get'] } },
    routing: { request: { url: '=/v1/media/{{ toPathSegment($value) }}' } },
  },
];
