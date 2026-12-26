const dynamicApiPath = /^\/(?:v1\/)?(?:auth|admin|teacher|student|sessions|attempts|notifications|library)(?:\/|$)/i;
const libraryAssetPath = /^\/(?:v1\/)?library\/[^/]+\/assets\//i;

export function apiCacheControl(req, res, next) {
  if (dynamicApiPath.test(req.path) && !libraryAssetPath.test(req.path)) {
    res.set('Cache-Control', 'no-store');
    if (req.method === 'GET' || req.method === 'HEAD') {
      // Ignore validators from responses cached before the no-store policy.
      // Preserve the wildcard precondition and all mutation preconditions.
      if (req.headers['if-none-match']?.trim() !== '*') {
        delete req.headers['if-none-match'];
      }
      delete req.headers['if-modified-since'];
    }
  }
  next();
}
