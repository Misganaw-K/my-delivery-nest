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
      
      // Get request object once
      const request = context.switchToHttp().getRequest()
      
      // Special debugging for available-orders endpoint
      if (request.url.includes('available-orders')) {
        console.log('🔍 DEBUG available-orders endpoint:')
        console.log('   Handler roles:', requiredRoles)
        console.log('   Class roles:', this.reflector.get<UserRole[]>(ROLES_KEY, context.getClass()))
        console.log('   All roles:', this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [context.getHandler(), context.getClass()]))
      }

      if (!requiredRoles) {
        console.log('🔓 RolesGuard: No role requirements, allowing access')
        return true
      }

      const user = request.user

      console.log('🔍 RolesGuard Debug:', {
        requiredRoles,
        user: user ? {
          id: user.id,
          role: user.role,
          phone: user.phone
        } : 'No user',
        url: request.url,
        method: request.method
      })

      if (!user || !user.role) {
        console.error('❌ RolesGuard: User or role missing')
        return false
      }

      const hasRole = requiredRoles.includes(user.role)
      console.log(hasRole ? '✅ RolesGuard: Access granted' : '❌ RolesGuard: Access denied')
      
      return hasRole
    } catch (error) {
      console.error('❌ RolesGuard error:', error)
      return false
    }
  }
}
