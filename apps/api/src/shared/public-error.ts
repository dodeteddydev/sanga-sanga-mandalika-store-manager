import type { Response } from "express";

export class PublicError extends Error {
  constructor(publicStatus: number, message: string) {
    super(message);
    this.publicStatus = publicStatus;
  }

  readonly publicStatus: number;
}

export function respondToPublicError(error: unknown, res: Response): void {
  if (!(error instanceof PublicError)) throw error;
  res.status(error.publicStatus).json({ message: error.message });
}
