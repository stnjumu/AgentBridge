/**
 * AgentBridge Server — JWT Authentication
 */

import jwt from 'jsonwebtoken';

const DEFAULT_SECRET = 'agentbridge-dev-secret-change-in-production';

export interface TokenPayload {
  userId: string;
  deviceType: 'mobile' | 'daemon';
  deviceName: string;
}

export class AuthService {
  private secret: string;

  constructor(secret?: string) {
    this.secret = secret ?? process.env.JWT_SECRET ?? DEFAULT_SECRET;
  }

  /** Generate a JWT token for a paired device */
  generateToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: '30d' });
  }

  /** Verify and decode a JWT token */
  verifyToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, this.secret) as TokenPayload;
    } catch {
      return null;
    }
  }

  /** Extract token from Authorization header */
  extractToken(authHeader: string | undefined): string | null {
    if (!authHeader?.startsWith('Bearer ')) return null;
    return authHeader.slice(7);
  }
}
