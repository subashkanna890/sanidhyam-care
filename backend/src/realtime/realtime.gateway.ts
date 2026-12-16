import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { AccessTokenPayload } from '../auth/jwt-auth.guard';

function parseCookieHeader(raw?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = decodeURIComponent(part.slice(eq + 1).trim());
    out[key] = val;
  }
  return out;
}

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  path: '/socket.io',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const cookies = parseCookieHeader(client.handshake.headers.cookie);
      const authHeader = client.handshake.auth?.token as string | undefined;
      const token = cookies.sanidhyam_access || authHeader;
      if (!token) {
        client.disconnect();
        return;
      }
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret:
          process.env.JWT_ACCESS_SECRET || 'sanidhyam-dev-access-secret-change-in-prod-32chars',
      });
      client.data.userId = payload.sub;
      client.data.role = payload.role;
      client.join(`user:${payload.sub}`);
      client.join(`role:${payload.role}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(_client: Socket) {
    // Socket.IO cleans up rooms automatically on disconnect
  }

  emitToUser(userId: string, event: string, data: unknown) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit(event, data);
  }

  emitToRole(role: string, event: string, data: unknown) {
    if (!this.server) return;
    this.server.to(`role:${role}`).emit(event, data);
  }

  emitBroadcast(event: string, data: unknown) {
    if (!this.server) return;
    this.server.emit(event, data);
  }
}
