import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { roleHasPermission, type AuthUser } from '@buktramco/types';
import { PERMISSION_KEY } from '../decorators/require-permission.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<string>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPermission) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user as AuthUser | undefined;
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }
    if (!roleHasPermission(user.role, requiredPermission)) {
      throw new ForbiddenException(
        `Access denied for role '${user.role}'. Missing permission: ${requiredPermission}.`,
      );
    }
    return true;
  }
}
