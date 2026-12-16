import { createRequire } from 'module';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const pushService = require('../src/services/pushService.js');

describe('pushService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn(async () => ({ ok: true }));
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });

  it('sendExpoPush skips non-Expo tokens', async () => {
    const r = await pushService.sendExpoPush('not-a-token', { title: 't', body: 'b' });
    expect(r.skipped).toBe(true);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('sendExpoPush posts to Expo for valid token', async () => {
    const r = await pushService.sendExpoPush('ExponentPushToken[abc]', {
      title: 'Yanıt',
      body: 'Merhaba',
      data: { type: 'reply' },
    });
    expect(r.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.to).toBe('ExponentPushToken[abc]');
    expect(body.title).toBe('Yanıt');
    expect(body.data.type).toBe('reply');
  });

  it('notifyUser skips empty uid', async () => {
    const r = await pushService.notifyUser(null, { title: 't', body: 'b' });
    expect(r.skipped).toBe(true);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('notifyListingOwnerOnReply skips self-reply', async () => {
    await pushService.notifyListingOwnerOnReply(
      { id: 'l1', authorId: 'same' },
      { id: 'r1', fromUserId: 'same', fromUserName: 'Ben', message: 'x' },
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('notifyHelperOnAccept skips when helper is owner', async () => {
    await pushService.notifyHelperOnAccept(
      { id: 'l1', authorId: 'owner', title: 'X' },
      { id: 'r1', fromUserId: 'owner' },
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
