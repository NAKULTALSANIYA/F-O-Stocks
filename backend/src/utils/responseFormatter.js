// Standardized API response helpers
const sendSuccess = (res, data, message = 'Success', statusCode = 200, meta = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  });
};

const sendError = (res, message = 'Internal Server Error', statusCode = 500, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
    timestamp: new Date().toISOString(),
  });
};

const paginate = (array, page = 1, limit = 20) => {
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(500, parseInt(limit, 10) || 50));
  const startIndex = (pageNum - 1) * limitNum;
  const endIndex = startIndex + limitNum;
  const results = array.slice(startIndex, endIndex);

  return {
    results,
    pagination: {
      currentPage: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(array.length / limitNum),
      totalResults: array.length,
      hasNext: endIndex < array.length,
      hasPrev: startIndex > 0,
    },
  };
};

module.exports = {
  sendSuccess,
  sendError,
  paginate,
};
