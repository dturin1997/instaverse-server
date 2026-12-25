export const asyncHandler = (handler) => (req, res, next) =>
  handler(req, res).catch(next);
