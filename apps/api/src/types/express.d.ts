declare global {
  namespace Express {
    interface Request {
      user?: any;
      rawBody?: Buffer;
      requestId?: string;
      accessToken?: string;
    }
  }
}

export {};
