/* eslint-disable @n8n/community-nodes/no-restricted-imports, @n8n/community-nodes/no-restricted-globals */
import { readFileSync } from 'node:fs';
import type { ILoadOptionsFunctions, INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import { StentorApi } from '../credentials/StentorApi.credentials.ts';
import { brand } from '../nodes/Stentor/brand.ts';
import { Stentor } from '../nodes/Stentor/Stentor.node.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const pkg = JSON.parse(read('../package.json'));
const codex = JSON.parse(read('../nodes/Stentor/Stentor.node.json'));
const node = new Stentor();
const props = node.description.properties;

/** Evaluates a `={{ ... }}` routing expression with plain JavaScript, for the simple ones. */
const evaluate = (expression: string, $value: unknown) => {
  const body = /^=\{\{([\s\S]*)\}\}$/.exec(expression)?.[1];
  if (!body) throw new Error(`not an expression: ${expression}`);
  return new Function('$value', `return (${body});`)($value);
};

const operationsOf = (resource: string) =>
  props.find((p) => p.name === 'operation' && p.displayOptions?.show?.resource?.includes(resource))
    ?.options as INodePropertyOptions[];
const field = (name: string, operation?: string): INodeProperties => {
  const found = props.find(
    (p) =>
      p.name === name && (!operation || p.displayOptions?.show?.operation?.includes(operation)),
  );
  if (!found) throw new Error(`no field ${name}`);
  return found;
};
const option = (collection: INodeProperties, name: string) =>
  (collection.options as INodeProperties[]).find((o) => o.name === name)!;

describe('brand and package metadata', () => {
  it('has the package name and links from brand.ts', () => {
    expect(pkg.name).toBe(`n8n-nodes-${brand.name.toLowerCase()}`);
    expect(pkg.author.name).toBeTruthy();
    expect(pkg.author.email).toMatch(/@/);
    expect(pkg.homepage).toBe(brand.docsUrl);
    expect(pkg.license).toBe('MIT');
    expect(pkg.keywords).toContain('n8n-community-node-package');
  });

  it('has no runtime dependencies and only n8n-workflow as a peer', () => {
    expect(pkg.dependencies ?? {}).toEqual({});
    expect(pkg.peerDependencies).toEqual({ 'n8n-workflow': '*' });
    expect(pkg.n8n.nodes).toEqual(['dist/nodes/Stentor/Stentor.node.js']);
    expect(pkg.n8n.credentials).toEqual(['dist/credentials/StentorApi.credentials.js']);
  });

  it('points the codex at the docs', () => {
    expect(codex.node).toBe(`${pkg.name}.${node.description.name}`);
    expect(codex.resources.primaryDocumentation[0].url).toBe(brand.docsUrl);
    expect(codex.resources.credentialDocumentation[0].url).toBe(`${brand.docsUrl}#credentials`);
  });
});

describe('credentials', () => {
  const credentials = new StentorApi();

  it('sends the key as a bearer token and checks it against /v1/usage', () => {
    expect(credentials.name).toBe(node.description.credentials?.[0]?.name);
    expect(credentials.authenticate).toEqual({
      type: 'generic',
      properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
    });
    expect(credentials.test.request).toMatchObject({ url: '/v1/usage', method: 'GET' });
  });

  it('marks the key as a password and defaults the base URL to the production API', () => {
    const [apiKey, baseUrl] = credentials.properties;
    expect(apiKey?.typeOptions?.password).toBe(true);
    expect(apiKey?.description).toContain(brand.testKeyPrefix);
    expect(baseUrl?.default).toBe(brand.apiUrl);
  });
});

describe('operations', () => {
  it('offers the operations SPEC section 11 lists', () => {
    expect(operationsOf('post').map((o) => o.value)).toEqual([
      'addToQueue',
      'create',
      'get',
      'getMetrics',
      'schedule',
    ]);
    expect(operationsOf('account').map((o) => o.value)).toEqual(['getAll', 'getMetrics']);
    expect(operationsOf('media').map((o) => o.value)).toEqual(['get', 'upload']);
    expect(node.description.usableAsTool).toBe(true);
  });

  it('routes each operation to its endpoint', () => {
    const route = (resource: string, value: string) =>
      operationsOf(resource).find((o) => o.value === value)?.routing?.request;
    expect(route('post', 'create')).toEqual({ method: 'POST', url: '/v1/posts' });
    expect(route('post', 'schedule')).toEqual({ method: 'POST', url: '/v1/posts' });
    expect(route('post', 'addToQueue')).toEqual({ method: 'POST', url: '/v1/posts' });
    expect(route('post', 'get')).toEqual({ method: 'GET' });
    expect(field('postId').routing?.request?.url).toBe('=/v1/posts/{{ toPathSegment($value) }}');
    expect(route('account', 'getAll')).toEqual({ method: 'GET', url: '/v1/accounts' });
    expect(route('media', 'upload')).toEqual({ method: 'POST', url: '/v1/media/import' });
    expect(field('mediaId').routing?.request?.url).toBe('=/v1/media/{{ toPathSegment($value) }}');
    expect(route('post', 'getMetrics')).toEqual({ method: 'GET' });
    expect(field('metricsPostId').routing?.request?.url).toBe(
      '=/v1/posts/{{ toPathSegment($value) }}/metrics',
    );
    expect(route('account', 'getMetrics')).toEqual({ method: 'GET' });
    expect(field('accountId').routing?.request?.url).toBe(
      '=/v1/accounts/{{ toPathSegment($value) }}/metrics',
    );
  });

  it('sends the metrics cache flags as query strings', () => {
    for (const operation of ['getMetrics']) {
      const options = props.filter(
        (p) =>
          p.name === 'metricsOptions' && p.displayOptions?.show?.operation?.includes(operation),
      );
      expect(options).toHaveLength(2);
      for (const collection of options) {
        const refresh = option(collection, 'refresh').routing!.send!;
        expect(refresh.property).toBe('refresh');
        expect(evaluate(refresh.value as string, true)).toBe('true');
        expect(evaluate(refresh.value as string, false)).toBe('false');
        expect(option(collection, 'cachedOnly').routing?.send?.property).toBe('cached_only');
      }
    }
    const postOptions = props.find(
      (p) => p.name === 'metricsOptions' && p.displayOptions?.show?.resource?.includes('post'),
    )!;
    expect(option(postOptions, 'accountId').routing?.send).toEqual({
      type: 'query',
      property: 'account_id',
    });
  });

  it('marks created posts as coming from n8n', () => {
    const source = field('source');
    expect(source.type).toBe('hidden');
    expect(source.default).toBe('n8n');
    expect(source.routing?.send).toEqual({ type: 'body', property: 'source' });
    expect(source.displayOptions?.show?.operation).toEqual(['addToQueue', 'create', 'schedule']);
  });

  it('sends queue: true only for Add to Queue', () => {
    const queue = field('queue');
    expect(queue.type).toBe('hidden');
    expect(queue.default).toBe(true);
    expect(queue.displayOptions?.show?.operation).toEqual(['addToQueue']);
    expect(queue.routing?.send).toEqual({ type: 'body', property: 'queue' });
  });

  it('sends the schedule time only for Schedule', () => {
    const scheduledAt = field('scheduledAt');
    expect(scheduledAt.required).toBe(true);
    expect(scheduledAt.displayOptions?.show?.operation).toEqual(['schedule']);
    expect(scheduledAt.routing?.send?.property).toBe('scheduled_at');
  });

  it('turns account and media lists into arrays', () => {
    const accounts = field('accounts').routing!.send!.value!;
    expect(evaluate(accounts, ['a', 'b'])).toEqual(['a', 'b']);
    expect(evaluate(accounts, 'a, b,')).toEqual(['a', 'b']);
    const extra = field('additionalFields', 'create');
    const media = option(extra, 'media').routing!.send!.value!;
    expect(evaluate(media, 'm1, m2')).toEqual(['m1', 'm2']);
  });

  it('parses platform options given as JSON text', () => {
    const extra = field('additionalFields', 'create');
    const value = option(extra, 'platformOptions').routing!.send!.value!;
    expect(evaluate(value, '{"mock":{"imitate":"x"}}')).toEqual({ mock: { imitate: 'x' } });
    expect(evaluate(value, { x: { text: 'hi' } })).toEqual({ x: { text: 'hi' } });
    expect(evaluate(value, '')).toEqual({});
  });

  it.each(['x', 'bluesky', 'mastodon', 'threads'])(
    'sends a %s thread inside platform_options',
    (platform) => {
      const extra = field('additionalFields', 'create');
      const thread = option(extra, `${platform}Thread`);
      expect(thread.routing?.send).toMatchObject({
        type: 'body',
        property: `platform_options.${platform}.thread`,
        propertyInDotNotation: true,
      });
      expect(evaluate(thread.routing!.send!.value!, '[{"text":"Second"}]')).toEqual([
        { text: 'Second' },
      ]);
    },
  );

  it('sends the idempotency key as a header', () => {
    const extra = field('additionalFields', 'create');
    expect(option(extra, 'idempotencyKey').routing?.request?.headers).toEqual({
      'Idempotency-Key': '={{$value}}',
    });
  });

  it('pages through accounts with next_cursor', () => {
    const returnAll = field('returnAll');
    expect(returnAll.routing?.operations?.pagination).toMatchObject({
      type: 'generic',
      properties: {
        continue: '={{ !!$response.body.next_cursor }}',
        request: { qs: { cursor: '={{ $response.body.next_cursor }}' } },
      },
    });
  });
});

describe('account list', () => {
  it('loads through a method, as routed options fail when the node is an AI Agent tool', async () => {
    expect(field('accounts', 'create').typeOptions).toEqual({ loadOptionsMethod: 'getAccounts' });
    const request = vi.fn(async () => ({
      data: [
        { id: '2', platform: 'x', display_name: null, username: 'someone' },
        { id: '1', platform: 'bluesky', display_name: 'A name', username: 'a' },
        { id: '3', platform: 'mock', display_name: '', username: null },
      ],
    }));
    const context = {
      getCredentials: async () => ({ baseUrl: 'https://api.example.test/' }),
      helpers: { httpRequestWithAuthentication: request },
    } as unknown as ILoadOptionsFunctions;
    expect(await node.methods.loadOptions.getAccounts.call(context)).toEqual([
      { name: 'bluesky: A name', value: '1' },
      { name: 'mock: 3', value: '3' },
      { name: 'x: someone', value: '2' },
    ]);
    expect(request).toHaveBeenCalledWith('stentorApi', {
      method: 'GET',
      url: 'https://api.example.test/v1/accounts',
      qs: { status: 'active', limit: 100 },
      json: true,
    });
  });
});
