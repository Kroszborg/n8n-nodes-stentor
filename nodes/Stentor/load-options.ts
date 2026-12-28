import type { ILoadOptionsFunctions, INodePropertyOptions } from 'n8n-workflow';

type Account = {
  id: string;
  platform: string;
  display_name: string | null;
  username: string | null;
};

/**
 * The active accounts for the "Account Names or IDs" field.
 *
 * This is a method, not declarative `loadOptions.routing`, because n8n drops the node's base URL
 * and credentials from routed options when the node is an AI Agent tool, and the list then fails
 * with "Invalid URL" (seen in n8n 3.7.6, 2026-12-28).
 */
export async function getAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
  const { baseUrl } = await this.getCredentials<{ baseUrl: string }>('stentorApi');
  const { data } = (await this.helpers.httpRequestWithAuthentication.call(this, 'stentorApi', {
    method: 'GET',
    url: `${baseUrl.replace(/\/+$/, '')}/v1/accounts`,
    qs: { status: 'active', limit: 100 },
    json: true,
  })) as { data: Account[] };
  return data
    .map((a) => ({ name: `${a.platform}: ${a.display_name || a.username || a.id}`, value: a.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
