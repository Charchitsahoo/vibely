import { SessionModel } from '../models/session.model.ts';
import { runQuery } from './run-query.ts';

export interface Session {
  /** Hash of the session token. */
  id: string;
  userId: string;
  expiresAt: Date;
}

export interface SessionRepository {
  create(session: Session): Promise<void>;
  findById(id: string): Promise<Session | null>;
  delete(id: string): Promise<void>;
}

export const mongoSessionRepository: SessionRepository = {
  async create({ id, userId, expiresAt }) {
    await runQuery(() => SessionModel.create({ _id: id, userId, expiresAt }));
  },

  async findById(id) {
    const document = await runQuery(() => SessionModel.findById(id));
    return document && { id, userId: document.userId.toString(), expiresAt: document.expiresAt };
  },

  async delete(id) {
    await runQuery(() => SessionModel.deleteOne({ _id: id }));
  },
};
