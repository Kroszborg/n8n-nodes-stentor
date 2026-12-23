/**
 * API key credentials (SPEC section 11). The key goes in `Authorization: Bearer` (docs/api.md);
 * the base URL lets self-hosted, staging and local APIs work too.
 *
 * Docs checked 2026-12-20: https://docs.n8n.io/connect/create-nodes/build-your-node/reference/credentials-files
 */
import type {
  IAuthenticateGeneric,
  Icon,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';
import { brand } from '../nodes/Stentor/brand';

export class StentorApi implements ICredentialType {
  name = 'stentorApi';

  displayName = `${brand.name} API`;

  icon: Icon = {
    light: 'file:../nodes/Stentor/stentor.svg',
    dark: 'file:../nodes/Stentor/stentor.dark.svg',
  };

  documentationUrl = brand.docsUrl;

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      required: true,
      default: '',
      description: `Create a key in the dashboard under API keys (${brand.apiKeysUrl}). Test keys (${brand.testKeyPrefix}...) post only to the mock platform and cost nothing; live keys (${brand.liveKeyPrefix}...) publish for real and spend credits.`,
    },
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      required: true,
      default: brand.apiUrl,
      description: 'The API address. Change it only for a local or staging API.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
      url: '/v1/usage',
      method: 'GET',
    },
  };
}
