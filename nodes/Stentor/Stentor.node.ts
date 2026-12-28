/**
 * Declarative-style n8n node for the public API (SPEC section 11): create and schedule posts, get
 * a post, list accounts and upload media from a URL. It has no runtime dependencies, as n8n's
 * verification guidelines require; brand values come from ./brand (generated).
 *
 * Docs checked 2026-12-20:
 * - https://docs.n8n.io/connect/create-nodes/build-your-node/reference/base-files/declarative-style-parameters
 * - https://docs.n8n.io/connect/create-nodes/build-your-node/reference/verification-guidelines
 * - https://github.com/n8n-io/n8n-nodes-starter (layout, eslint config, package.json "n8n" field)
 */
import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { brand } from './brand';
import { getAccounts } from './load-options';
import { accountFields, accountOperations } from './resources/account';
import { mediaFields, mediaOperations } from './resources/media';
import { postFields, postOperations } from './resources/post';

export class Stentor implements INodeType {
  methods = { loadOptions: { getAccounts } };

  description: INodeTypeDescription = {
    displayName: brand.name,
    name: 'stentor',
    icon: { light: 'file:stentor.svg', dark: 'file:stentor.dark.svg' },
    group: ['output'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Publish and schedule social media posts to many platforms with one API',
    defaults: { name: brand.name },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'stentorApi', required: true }],
    requestDefaults: {
      baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    },
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Account', value: 'account' },
          { name: 'Media', value: 'media' },
          { name: 'Post', value: 'post' },
        ],
        default: 'post',
      },
      ...postOperations,
      ...postFields,
      ...accountOperations,
      ...accountFields,
      ...mediaOperations,
      ...mediaFields,
    ],
  };
}
