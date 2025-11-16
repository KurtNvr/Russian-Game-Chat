import jwt from 'jsonwebtoken';

export async function verifyToken(token: string): Promise<any> {
  try {
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      throw new Error('NEXTAUTH_SECRET is not defined');
    }

    const decoded = jwt.verify(token, secret) as any;
    return {
      id: decoded.id,
      email: decoded.email,
      username: decoded.username
    };
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}