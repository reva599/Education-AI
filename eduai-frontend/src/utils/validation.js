export function normalizeErrors(err) {
  if (!err) return [];
  const resp = err.response?.data;
  if (resp?.errors && Array.isArray(resp.errors)) {
    return resp.errors.map(e => ({ field: e.param || e.field || null, msg: e.msg || e.message || String(e) }));
  }
  if (resp?.message) return [{ field: null, msg: resp.message }];
  return [{ field: null, msg: err.message || 'Unknown error' }];
}
