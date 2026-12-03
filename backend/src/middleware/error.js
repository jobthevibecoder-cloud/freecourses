export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const errorHandler = (err, req, res, next) => {
  if (err.name === 'ZodError') {
    const i = err.issues[0];
    return res.status(400).json({ error: `${i.path.join('.') || 'input'}: ${i.message}` });
  }
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
};