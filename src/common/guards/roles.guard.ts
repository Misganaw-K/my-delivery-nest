import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { UserRole } from "../enums/user-role.enum"
import { ROLES_KEY } from "../decorators/roles.decorator"

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    try {
      const requiredRoles = this.reflector.get<UserRole[]>(
        ROLES_KEY,
        context.getHandler()
      )

      if (!requiredRoles) {
        return true
      }

      const request = context.switchToHttp().getRequest()
      const user = request.user

      if (!user || !user.role) {
        return false
      }

      return requiredRoles.includes(user.role)
    } catch (error) {
      console.error('RolesGuard error:', error)
      return false
    }
  }
}
