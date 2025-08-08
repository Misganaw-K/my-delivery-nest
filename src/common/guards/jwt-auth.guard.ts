import { Injectable, type ExecutionContext, UnauthorizedException } from "@nestjs/common"
import { AuthGuard } from "@nestjs/passport"
import { Reflector } from "@nestjs/core"

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  constructor(private reflector: Reflector) {
    super()
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>("isPublic", [context.getHandler(), context.getClass()])

    if (isPublic) {
      return true
    }

    return super.canActivate(context)
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    // Log authentication errors for debugging
    if (err || !user) {
      console.error('🔐 JWT Authentication Failed:', {
        error: err?.message || 'No error',
        info: info?.message || 'No info',
        user: user ? 'User exists' : 'No user',
        request: {
          url: context.switchToHttp().getRequest().url,
          method: context.switchToHttp().getRequest().method,
          headers: {
            authorization: context.switchToHttp().getRequest().headers.authorization ? 'Present' : 'Missing'
          }
        }
      })
      throw err || new UnauthorizedException('Authentication failed')
    }
    
    console.log('✅ JWT Authentication Success:', {
      userId: user.id,
      role: user.role,
      phone: user.phone
    })
    
    return user
  }
}
