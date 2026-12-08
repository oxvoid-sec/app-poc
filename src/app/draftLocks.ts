const leases = new Map<string, Promise<(() => void) | null>>();

export function draftLockName(id: string) {
  return "bgfe-sp01:draft:" + id;
}

export function reserveDraft(id: string) {
  if (!navigator.locks) return Promise.resolve(true);

  let lease = leases.get(id);
  if (!lease) {
    lease = new Promise<(() => void) | null>((resolve, reject) => {
      void navigator.locks.request(draftLockName(id), { ifAvailable: true }, (lock) => {
        if (!lock) {
          resolve(null);
          return;
        }
        return new Promise<void>((release) => resolve(release));
      }).catch(reject);
    });
    leases.set(id, lease);
  }

  const reservation = lease;
  return reservation.then((release) => {
    if (!release && leases.get(id) === reservation) leases.delete(id);
    return Boolean(release);
  }, (error) => {
    if (leases.get(id) === reservation) leases.delete(id);
    throw error;
  });
}

export async function releaseDraft(id: string) {
  const lease = leases.get(id);
  if (!lease) return;
  leases.delete(id);
  const release = await lease;
  release?.();
}
