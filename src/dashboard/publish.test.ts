// @vitest-environment jsdom
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import dashboardHtml from './index.html?raw';

const shortcut = (id: string, label: string, createdAt: number) => ({
  id,
  label,
  selector: `#${id}`,
  scope: 'domain',
  createdAt,
  shortcut: { key: id, ctrl: false, shift: false, alt: false, meta: false }
});

const named = shortcut('compose', 'Compose', 3);
const unnamed = shortcut('icon', 'Unnamed Shortcut', 2);
const blank = shortcut('blank', '  ', 1);

const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  if (url.includes('googleapis.com')) {
    return { ok: true, json: async () => ({ id: 'g-1', email: 'ada@example.com', name: 'Ada', picture: '' }) };
  }
  if (init?.method === 'POST') return { ok: true, json: async () => ({}) };
  return { ok: true, json: async () => ({ packs: [] }) };
});

const publishRequests = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');
const shareButton = () => document.getElementById('submit-modal-share-btn') as HTMLButtonElement;
const warning = () => document.getElementById('submit-unnamed-warning') as HTMLElement;

function checkboxFor(label: string) {
  const rows = Array.from(document.querySelectorAll('#submit-shortcuts-list > div'));
  const row = rows.find(r => r.querySelector('.submit-shortcut-name')?.textContent === label)!;
  return row.querySelector('input[type="checkbox"]') as HTMLInputElement;
}

describe('publishing to the community', () => {
  beforeAll(async () => {
    document.body.innerHTML = dashboardHtml.match(/<body[^>]*>([\s\S]*)<\/body>/)![1];
    const local: Record<string, unknown> = {
      extensionId: 'me',
      shortcuts: { 'mail.test': [named, unnamed, blank] }
    };
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn(async (key: string) => (key in local ? { [key]: local[key] } : {})),
          set: vi.fn(async (items: Record<string, unknown>) => { Object.assign(local, items); }),
          remove: vi.fn()
        },
        sync: { get: vi.fn(async () => ({ signedUp: true })), set: vi.fn() },
        onChanged: { addListener: vi.fn() }
      },
      identity: { getAuthToken: vi.fn((_options, callback) => callback('token')) },
      runtime: {}
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('alert', vi.fn());
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await import('./main');
    await vi.waitFor(() => expect(document.getElementById('user-name')!.textContent).toBe('Ada'));
  });

  beforeEach(() => {
    fetchMock.mockClear();
    vi.mocked(alert).mockClear();
    (document.querySelector('.submit-to-library-btn') as HTMLButtonElement).click();
  });

  it('marks the shortcuts that still need a name', () => {
    const list = document.getElementById('submit-shortcuts-list')!;

    expect(list.querySelectorAll('.needs-name')).toHaveLength(2);
    expect(warning().hidden).toBe(true);
  });

  it('publishes nothing while an unnamed shortcut is selected, and says why', async () => {
    shareButton().click();

    await vi.waitFor(() => expect(warning().hidden).toBe(false));
    expect(warning().textContent).toMatch(/unnamed/i);
    expect(publishRequests()).toHaveLength(0);
  });

  it('publishes once every selected shortcut has a name', async () => {
    shareButton().click();
    checkboxFor('Unnamed Shortcut').click();
    checkboxFor('  ').click();

    expect(warning().hidden).toBe(true);
    shareButton().click();

    await vi.waitFor(() => expect(publishRequests()).toHaveLength(1));
    const body = JSON.parse(publishRequests()[0][1]!.body as string);
    expect(body.shortcuts.map((s: { id: string }) => s.id)).toEqual(['compose']);
  });

  it('refuses to publish a single unnamed shortcut from its row', async () => {
    document.getElementById('submit-modal-cancel')!.click();
    const row = Array.from(document.querySelectorAll('tr.domain-shortcut-row'))
      .find(r => r.querySelector('td')?.textContent === 'Unnamed Shortcut')!;
    const publish = Array.from(row.querySelectorAll('span')).find(s => s.textContent === 'Publish')!;

    publish.click();

    await vi.waitFor(() => expect(alert).toHaveBeenCalledWith(expect.stringMatching(/unnamed/i)));
    expect(publishRequests()).toHaveLength(0);
  });
});
